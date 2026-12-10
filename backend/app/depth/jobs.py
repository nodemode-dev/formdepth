import queue
import threading
import time
from pathlib import Path

from app.depth import service, writers
from app.depth.normalise import FlatMap
from app.doc import events
from app.project.store import ProjectError, project
from app.video.depth import Stopped as VideoStopped

DEFAULT_FORMATS = ("png16", "tiff32")
PREVIEW = "png8"

_queue: "queue.Queue[dict]" = queue.Queue()
_lock = threading.Lock()
_state: dict = {"current": None, "worker": None, "stop": threading.Event(), "next": 1, "jobs": {}}


def _publish(job: dict, status: str, **more) -> None:
    job["status"] = status
    message = {"type": "depth", "job": job["id"], "status": status, "model": job["model"], "total": len(job["items"]), "done": job["done"]}
    message.update(more)
    events.publish(message)


def result_id(model_id: str, size: int) -> str:
    return "%s@%d" % (model_id, size)


def run_item(item_id: str, model_id: str, input_size: int | None, formats, cmap: str, near_white: bool) -> dict:
    store = project()
    entry = store.item(item_id)
    model = service.check(model_id)
    size = service.size_for(model, input_size)
    result = service.estimate(model_id, store.source(item_id), size)
    rid = result_id(model_id, size)
    folder = store.item_dir(item_id) / "results" / rid.replace("@", "-")
    stem = Path(entry["name"]).stem or item_id
    wanted = list(dict.fromkeys([PREVIEW, *formats]))
    written = service.write_all(result, folder, stem, wanted, cmap, near_white, plain=(PREVIEW,))
    written.update({"id": rid, "model": model_id, "at": time.strftime("%Y-%m-%dT%H:%M:%S%z"), "preview": written["files"][PREVIEW], "nearWhite": near_white})
    return store.add_result(item_id, written)


def _video(job: dict, item_id: str, index: int, stop) -> dict:
    from app.video import depth as video_depth

    last_tick = {"t": 0.0}

    def report(done: int, total: int) -> None:
        now = time.monotonic()
        if done == total or now - last_tick["t"] >= 0.25:
            last_tick["t"] = now
            _publish(job, "frame", item=item_id, index=index, frame=done, frames=total)

    return video_depth.run(item_id, job["model"], job["inputSize"], job["nearWhite"], job["temporal"], job["first"], job["last"], stop, report)


def _work() -> None:
    while True:
        job = _queue.get()
        stop = _state["stop"]
        with _lock:
            _state["current"] = job
        _publish(job, "running")
        try:
            for index, item_id in enumerate(job["items"]):
                if stop.is_set():
                    _publish(job, "stopped")
                    break
                try:
                    if project().item(item_id).get("kind") == "video":
                        made = _video(job, item_id, index, stop)
                    else:
                        made = run_item(item_id, job["model"], job["inputSize"], job["formats"], job["cmap"], job["nearWhite"])
                    job["done"] += 1
                    _publish(job, "item", item=item_id, index=index, result=made["id"], seconds=made["seconds"])
                except (FlatMap, ProjectError, ValueError) as exc:
                    if isinstance(exc, service.Refused):
                        raise
                    job["failed"].append({"item": item_id, "error": str(exc)})
                    _publish(job, "item_failed", item=item_id, index=index, error=str(exc))
                except VideoStopped:
                    _publish(job, "stopped")
                    break
            else:
                _publish(job, "done", failed=job["failed"])
        except service.Refused as exc:
            _publish(job, "failed", error=str(exc))
        except Exception as exc:
            _publish(job, "failed", error="%s: %s" % (type(exc).__name__, exc))
        finally:
            with _lock:
                _state["current"] = None
                if _queue.empty():
                    stop.clear()
            _queue.task_done()


def submit(items: list[str], model_id: str, input_size: int | None, formats, cmap: str, near_white: bool, temporal: float = 0.3, first: int = 0, last: int = -1) -> dict:
    if not 0.0 <= temporal <= 0.95:
        raise service.Refused("temporal is from 0 (none) to 0.95, not %g." % temporal)
    model = service.check(model_id)
    size = service.size_for(model, input_size)
    unknown = [f for f in formats if f not in writers.FORMATS]
    if unknown:
        raise service.Refused("FormDepth writes %s, not %s." % (", ".join(writers.FORMATS), ", ".join(unknown)))
    if cmap:
        from app.depth import colour

        try:
            colour.lut(cmap)
        except ValueError as exc:
            raise service.Refused(str(exc))
    store = project()
    for item_id in items:
        try:
            entry = store.item(item_id)
        except ProjectError as exc:
            raise service.Refused(str(exc))
        frames = 0
        if model.extra.get("video") and entry.get("kind") == "video":
            count = int(entry.get("frames") or 0)
            end = count - 1 if last < 0 else min(last, count - 1)
            frames = max(0, end - max(0, first) + 1)
        service.fits(model, int(entry["width"]), int(entry["height"]), size, frames)
    with _lock:
        job = {"id": "j%d" % _state["next"], "items": list(items), "model": model_id, "inputSize": size, "formats": list(formats), "cmap": cmap, "nearWhite": near_white, "temporal": temporal, "first": first, "last": last, "done": 0, "failed": [], "status": "queued"}
        _state["next"] += 1
        _state["jobs"][job["id"]] = job
        if _state["worker"] is None:
            _state["worker"] = threading.Thread(target=_work, name="depth-jobs", daemon=True)
            _state["worker"].start()
    _queue.put(job)
    _publish(job, "queued")
    return {"job": job["id"], "items": len(items), "model": model_id, "inputSize": size}


def stop() -> dict:
    with _lock:
        current = _state["current"]
        dropped = 0
        while True:
            try:
                job = _queue.get_nowait()
            except queue.Empty:
                break
            _queue.task_done()
            dropped += 1
            _publish(job, "stopped")
        if current is not None:
            _state["stop"].set()
    return {"running": current["id"] if current else None, "dropped": dropped}


def status() -> dict:
    with _lock:
        current = _state["current"]
        return {
            "running": None if current is None else {k: current[k] for k in ("id", "model", "inputSize", "done", "status")} | {"total": len(current["items"])},
            "queued": _queue.qsize(),
            "jobs": [{k: j[k] for k in ("id", "model", "inputSize", "done", "status", "failed")} | {"total": len(j["items"])} for j in list(_state["jobs"].values())[-20:]],
        }
