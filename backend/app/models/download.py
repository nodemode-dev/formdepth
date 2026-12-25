import hashlib
import os
import re
import shutil
import threading
import time
import urllib.error
import urllib.request

from app import __version__
from app.doc import events
from app.models import licences, store
from app.models.catalogue import File, Model

CHUNK = 1 << 20
TICK = 0.25
TIMEOUT = 60

_jobs: dict[str, dict] = {}
_lock = threading.Lock()


class Cancelled(Exception):
    pass


def _publish(model: Model, status: str, **more) -> None:
    message = {"type": "model", "id": model.id, "status": status, "size": model.size}
    message.update(more)
    events.publish(message)


def _hash_existing(temp, digest, stop: threading.Event) -> int:
    done = 0
    with open(temp, "rb") as handle:
        while True:
            if stop.is_set():
                raise Cancelled()
            block = handle.read(CHUNK)
            if not block:
                return done
            digest.update(block)
            done += len(block)


def _fetch(model: Model, file: File, stop: threading.Event, report) -> None:
    if store.file_ready(model, file.path):
        report(file.size)
        return
    target = store.path(model, file.path)
    temp = store.part(model, file.path)
    target.parent.mkdir(parents=True, exist_ok=True)
    if temp.is_file() and temp.stat().st_size > file.size:
        temp.unlink()
    digest = hashlib.sha256()
    start = _hash_existing(temp, digest, stop) if temp.is_file() else 0
    report(start)
    if start < file.size:
        request = urllib.request.Request(model.url(file), headers={"User-Agent": "FormDepth/%s" % __version__})
        if start:
            request.add_header("Range", "bytes=%d-" % start)
        with urllib.request.urlopen(request, timeout=TIMEOUT) as answer:
            if start and answer.status != 206:
                start = 0
                digest = hashlib.sha256()
            with open(temp, "ab" if start else "wb") as out:
                done = start
                while True:
                    if stop.is_set():
                        raise Cancelled()
                    block = answer.read(CHUNK)
                    if not block:
                        break
                    out.write(block)
                    digest.update(block)
                    done += len(block)
                    report(done)
    got = temp.stat().st_size
    if got != file.size or digest.hexdigest() != file.sha256:
        temp.unlink(missing_ok=True)
        raise ValueError("%s of %s did not match the catalogue (%d bytes, sha256 %s), so it was deleted. Try again; if it fails twice the publisher may have changed the file." % (file.path, model.title, got, digest.hexdigest()[:12]))
    os.replace(temp, target)
    store.mark_verified(model, file.path)


def _drop_old_revisions(model: Model) -> None:
    current = store.folder(model)
    for other in current.parent.iterdir():
        # Deletes a whole folder: only ever one named like a Hub commit, never a link.
        if other.name != current.name and re.fullmatch(r"[0-9a-f]{40}", other.name) and other.is_dir() and not other.is_symlink():
            shutil.rmtree(other, ignore_errors=True)


def _work(model: Model, stop: threading.Event) -> None:
    base = 0
    last = {"t": 0.0}

    def report(done_in_file: int) -> None:
        now = time.monotonic()
        if now - last["t"] >= TICK:
            last["t"] = now
            _publish(model, "downloading", have=base + done_in_file)

    try:
        for file in model.files:
            _fetch(model, file, stop, report)
            base += file.size
        _drop_old_revisions(model)
        _publish(model, "installed", have=model.size)
    except Cancelled:
        _publish(model, "cancelled", have=store.have(model))
    except (urllib.error.URLError, OSError, ValueError) as exc:
        _publish(model, "failed", have=store.have(model), error=str(getattr(exc, "reason", None) or exc))
    finally:
        with _lock:
            _jobs.pop(model.id, None)


def start(model: Model) -> dict:
    licences.require(model)
    if store.installed(model):
        return {"id": model.id, "status": "installed"}
    with _lock:
        if model.id in _jobs:
            return {"id": model.id, "status": "downloading"}
        stop = threading.Event()
        thread = threading.Thread(target=_work, args=(model, stop), name="model-" + model.id, daemon=True)
        _jobs[model.id] = {"stop": stop, "thread": thread}
    _publish(model, "downloading", have=store.have(model))
    thread.start()
    return {"id": model.id, "status": "downloading"}


def cancel(model: Model) -> dict:
    with _lock:
        job = _jobs.get(model.id)
    if not job:
        return {"id": model.id, "status": "idle"}
    job["stop"].set()
    return {"id": model.id, "status": "cancelling"}


def remove(model: Model) -> dict:
    if running(model.id):
        raise ValueError("%s is downloading. Cancel the download first, then remove it." % model.title)
    folder = store.folder(model)
    freed = 0
    if folder.is_dir():
        for item in sorted(folder.rglob("*"), reverse=True):
            if item.is_file():
                freed += item.stat().st_size
                item.unlink()
            elif item.is_dir():
                item.rmdir()
        folder.rmdir()
        parent = folder.parent
        if parent.is_dir() and not any(parent.iterdir()):
            parent.rmdir()
    _publish(model, "removed", have=0)
    return {"id": model.id, "status": "removed", "freed": freed}


def running(model_id: str) -> bool:
    with _lock:
        return model_id in _jobs


def wait(model_id: str, timeout: float | None = None) -> None:
    with _lock:
        job = _jobs.get(model_id)
    if job:
        job["thread"].join(timeout)
