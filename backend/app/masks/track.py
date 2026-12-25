import os
import shutil
import tempfile
import threading
import time
from pathlib import Path

from app.doc import events
from app.masks.refine import Shape, alpha

MAX_FRAMES = 600
VIDEO_MODELS = ("sam21-base-plus-video", "sam21-tiny-video")
RAW = "raw_%06d.png"
ALPHA = "alpha_%06d.png"
MARGIN = 0.12

_lock = threading.Lock()
_state: dict = {"job": None, "stop": threading.Event(), "thread": None, "predictor": None, "model": None}


class TrackError(ValueError):
    pass


class Stopped(Exception):
    pass


def _publish(job: dict, status: str, **more) -> None:
    job["status"] = status
    events.publish({"type": "mask", "status": status, "job": job["id"], "item": job["item"], "mask": job["mask"], "first": job["first"], "last": job["last"], **more})


def video_model(wanted: str = "") -> str:
    from app.models import catalogue, store

    if wanted:
        return wanted
    for model_id in VIDEO_MODELS:
        if store.installed(catalogue.find(model_id)):
            return model_id
    return ""


def _torch_predictor(model):
    from app.depth import runtime
    from app.models import store

    runtime.vendor_path()
    import torch
    from sam2.build_sam import build_sam2_video_predictor

    device = runtime.report()["torch"].get("device", "cpu")
    if _state["model"] != model.id:
        _state["predictor"] = None
        _state["predictor"] = build_sam2_video_predictor(model.extra["config"], str(store.path(model, model.files[0].path)), device=device)
        _state["model"] = model.id
    return _state["predictor"], torch, device


def _write(folder: Path, index: int, mask, shape: Shape) -> None:
    import numpy as np

    from app.masks.segment import png

    raw = (np.asarray(mask) > 0).astype(np.uint8) * 255
    for name, plane in ((RAW % (index + 1), raw), (ALPHA % (index + 1), alpha(raw, shape))):
        target = folder / name
        temp = target.with_name(target.name + ".part")
        temp.write_bytes(png(plane))
        os.replace(temp, target)


def _order(job: dict) -> list[int]:
    start = job["start"]
    return list(range(start, job["last"] + 1)) + list(range(start - 1, job["first"] - 1, -1))


def _with_torch(job: dict, model, seed, folder: Path, shape: Shape, report) -> str:
    from app.project.store import project
    from app.video import frames as frame_files

    predictor, torch, device = _torch_predictor(model)
    item_dir = project().item_dir(job["item"])
    temp = Path(tempfile.mkdtemp(prefix="formdepth-track-"))
    try:
        for n, index in enumerate(range(job["first"], job["last"] + 1)):
            source = frame_files.frame_path(item_dir, index)
            target = temp / ("%06d.jpg" % n)
            try:
                os.link(source, target)
            except OSError:
                shutil.copyfile(source, target)
        with torch.inference_mode():
            state = predictor.init_state(str(temp), offload_video_to_cpu=True, offload_state_to_cpu=device == "cpu")
            predictor.add_new_mask(state, job["start"] - job["first"], 1, seed)
            done = 0
            for reverse in (False, True):
                if reverse and job["start"] == job["first"]:
                    continue
                for local, _, logits in predictor.propagate_in_video(state, start_frame_idx=job["start"] - job["first"], reverse=reverse):
                    if _state["stop"].is_set():
                        raise Stopped()
                    index = job["first"] + int(local)
                    if reverse and index == job["start"]:
                        continue
                    _write(folder, index, (logits[0, 0] > 0).cpu().numpy(), shape)
                    done += 1
                    report(done)
            predictor.reset_state(state)
    finally:
        shutil.rmtree(temp, ignore_errors=True)
    return "sam2.1-memory"


def _box_of(mask):
    import numpy as np

    ys, xs = np.nonzero(mask)
    if xs.size == 0:
        return None
    h, w = mask.shape
    x0, x1, y0, y1 = xs.min(), xs.max(), ys.min(), ys.max()
    mx, my = (x1 - x0) * MARGIN, (y1 - y0) * MARGIN
    return (max(0.0, x0 - mx), max(0.0, y0 - my), min(w - 1.0, x1 + mx), min(h - 1.0, y1 + my))


def _inner_point(mask):
    import cv2
    import numpy as np

    inside = cv2.distanceTransform((np.asarray(mask) > 0).astype(np.uint8), cv2.DIST_L2, 5)
    y, x = np.unravel_index(int(np.argmax(inside)), inside.shape)
    return float(x), float(y)


def _with_onnx(job: dict, seed, folder: Path, shape: Shape, report) -> str:
    from app.masks import segment

    done = 1
    report(done)
    for leg in (range(job["start"] + 1, job["last"] + 1), range(job["start"] - 1, job["first"] - 1, -1)):
        previous = seed
        for index in leg:
            if _state["stop"].is_set():
                raise Stopped()
            box = _box_of(previous)
            if box is None:
                raise TrackError("The object was lost before frame %d; draw the mask again nearer to it." % index)
            x, y = _inner_point(previous)
            mask, _, _ = segment.select(job["item"], [[x, y, True]], list(box), index, job["imageModel"])
            _write(folder, index, mask, shape)
            previous = mask
            done += 1
            report(done)
    return "reprompt"


def _run(job: dict) -> None:
    import cv2

    from app.models import catalogue
    from app.project.store import project

    store_ = project()
    work = None
    try:
        record = store_.mask(job["item"], job["mask"])
        seed = cv2.imread(record["files"]["mask"], cv2.IMREAD_GRAYSCALE) > 0
        shape = Shape.of({k: record.get(k) for k in ("invert", "grow", "feather")})
        folder = store_.mask_dir(job["item"]) / job["mask"] / "track"
        work = folder.with_name("track.part")
        shutil.rmtree(work, ignore_errors=True)
        work.mkdir(parents=True)
        _write(work, job["start"], seed, shape)
        total = job["last"] - job["first"] + 1
        last_tick = {"t": 0.0}

        def report(done: int) -> None:
            now = time.monotonic()
            if done == total or now - last_tick["t"] >= 0.25:
                last_tick["t"] = now
                _publish(job, "frame", frame=done, frames=total)

        _publish(job, "running", frames=total)
        started = time.monotonic()
        model = catalogue.find(job["model"]) if job["model"] else None
        how = _with_torch(job, model, seed, work, shape, report) if model is not None else _with_onnx(job, seed, work, shape, report)
        record = store_.mask(job["item"], job["mask"])
        earlier = folder.with_name("track.old")
        shutil.rmtree(earlier, ignore_errors=True)
        if folder.exists():
            os.replace(folder, earlier)
        os.replace(work, folder)
        shutil.rmtree(earlier, ignore_errors=True)
        record["track"] = {"first": job["first"], "last": job["last"], "start": job["start"], "how": how, "model": job["model"] or job["imageModel"],
                           "pattern": str(folder / ALPHA), "raw": str(folder / RAW), "seconds": round(time.monotonic() - started, 2), "at": time.strftime("%Y-%m-%dT%H:%M:%S")}
        store_.put_mask(job["item"], record)
        _publish(job, "done", frames=total, how=how, seconds=record["track"]["seconds"])
    except Stopped:
        _publish(job, "stopped")
    except Exception as exc:
        _publish(job, "failed", error="%s" % exc if isinstance(exc, (TrackError, ValueError)) else "%s: %s" % (type(exc).__name__, exc))
    finally:
        if work is not None:
            shutil.rmtree(work, ignore_errors=True)
        with _lock:
            _state["job"] = None


def start(item_id: str, mask_id: str, first: int, last: int, model_id: str = "") -> dict:
    from app.depth import service
    from app.masks import segment
    from app.models import catalogue
    from app.project.store import project

    entry = project().item(item_id)
    if entry.get("kind") != "video":
        raise TrackError("%s is a picture; only a video's mask is followed through frames." % entry["name"])
    record = project().mask(item_id, mask_id)
    drawn = int(record.get("frame", -1))
    count = int(entry.get("frames") or 0)
    last = count - 1 if last < 0 else last
    if not 0 <= first <= drawn <= last < count:
        raise TrackError("The range %d to %d must hold frame %d, where %s was drawn, inside the video's 0 to %d." % (first, last, drawn, record["name"], count - 1))
    if last - first + 1 > MAX_FRAMES:
        raise TrackError("Follow up to %d frames at a time; %d to %d is %d." % (MAX_FRAMES, first, last, last - first + 1))
    chosen = video_model(model_id)
    if chosen:
        try:
            model = service.check(chosen, task=catalogue.MASK)
        except service.Refused as exc:
            raise TrackError(str(exc))
        if model.runner != "sam-torch":
            raise TrackError("%s masks single pictures; follow a mask with %s." % (model.title, " or ".join(catalogue.find(m).title for m in VIDEO_MODELS)))
    with _lock:
        if _state["job"] is not None:
            raise TrackError("A mask is being followed already; wait for it or stop it with mask.stop.")
        job = {"id": "t%d" % int(time.time() * 1000), "item": item_id, "mask": mask_id, "first": first, "last": last, "start": drawn,
               "model": chosen, "imageModel": record.get("model") or segment.default_model(), "status": "queued"}
        _state["job"] = job
        _state["stop"].clear()
        _state["thread"] = threading.Thread(target=_run, args=(job,), name="formdepth-track", daemon=True)
        _state["thread"].start()
    return {"job": job["id"], "how": "sam2.1-memory" if chosen else "reprompt", "model": chosen or job["imageModel"], "frames": last - first + 1}


def stop() -> dict:
    with _lock:
        job = _state["job"]
        _state["stop"].set()
    return {"stopping": job["id"] if job else None}


def status() -> dict:
    with _lock:
        job = _state["job"]
        return {"running": dict(job) if job else None}


def reshape_track(record: dict, shape: Shape) -> None:
    import cv2

    track = record.get("track") or {}
    if not track.get("raw"):
        return
    from app.masks.segment import png

    for index in range(int(track["first"]), int(track["last"]) + 1):
        raw = cv2.imread(track["raw"] % (index + 1), cv2.IMREAD_GRAYSCALE)
        if raw is None:
            continue
        target = Path(track["pattern"] % (index + 1))
        temp = target.with_name(target.name + ".part")
        temp.write_bytes(png(alpha(raw, shape)))
        os.replace(temp, target)
