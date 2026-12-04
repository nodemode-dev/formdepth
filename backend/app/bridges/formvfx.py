import json
import os
import threading
import urllib.error
import urllib.request
from pathlib import Path

from app import __version__
from app.doc import events

DEFAULT_PORT = 8250
PROBE_TIMEOUT = 1.0
APPROVAL_TIMEOUT = 180.0
READ_TIMEOUT = 5.0
RENDERS_LISTED = 20
SOURCE = "formdepth"


class Unreachable(RuntimeError):
    pass


def _data_dir() -> Path:
    raw = os.environ.get("FORMVFX_DATA_DIR", "").strip()
    return Path(raw).expanduser() if raw else Path.home() / "Formvfx"


def _healthy(url: str) -> dict | None:
    try:
        with urllib.request.urlopen(url + "/api/health", timeout=PROBE_TIMEOUT) as answer:
            data = json.loads(answer.read().decode("utf-8"))
    except (urllib.error.URLError, OSError, ValueError):
        return None
    return data if isinstance(data, dict) and data.get("status") == "ok" else None


def find() -> dict:
    candidates = []
    given = os.environ.get("FORMVFX_URL", "").strip().rstrip("/")
    if given:
        candidates.append(given)
    try:
        record = json.loads((_data_dir() / "engine.json").read_text(encoding="utf-8"))
        url = record.get("url") if isinstance(record, dict) else None
        if isinstance(url, str) and url.startswith("http://127.0.0.1:"):
            candidates.append(url.rstrip("/"))
    except (OSError, ValueError):
        pass
    candidates.append("http://127.0.0.1:%s" % (os.environ.get("FORMVFX_PORT") or DEFAULT_PORT))
    for url in dict.fromkeys(candidates):
        health = _healthy(url)
        if health is not None:
            return {"running": True, "url": url, "version": health.get("version", "")}
    return {"running": False, "url": None, "version": ""}


def _rpc(url: str, command: str, params: dict) -> dict:
    body = json.dumps({"jsonrpc": "2.0", "id": 1, "method": "command.execute", "params": {"command": command, "params": params}}).encode("utf-8")
    request = urllib.request.Request(url + "/api/rpc", data=body, method="POST", headers={"Content-Type": "application/json", "x-formvfx-source": SOURCE, "User-Agent": "FormDepth/%s" % __version__})
    try:
        with urllib.request.urlopen(request, timeout=APPROVAL_TIMEOUT) as answer:
            data = json.loads(answer.read().decode("utf-8") or "{}")
    except (urllib.error.URLError, OSError, ValueError) as exc:
        raise Unreachable("FormVFX did not answer: %s." % getattr(exc, "reason", exc))
    if "error" in data:
        raise Unreachable("FormVFX said: %s" % (data["error"].get("message") or data["error"]))
    return data.get("result") or {}


def renders() -> dict:
    from app.depth.images import EXTENSIONS as PICTURES
    from app.video.frames import EXTENSIONS as VIDEOS

    found = find()
    if not found["running"]:
        return {"running": False, "renders": []}
    body = json.dumps({"jsonrpc": "2.0", "id": 1, "method": "render.status", "params": {}}).encode("utf-8")
    request = urllib.request.Request(found["url"] + "/api/rpc", data=body, method="POST", headers={"Content-Type": "application/json", "x-formvfx-source": SOURCE, "User-Agent": "FormDepth/%s" % __version__})
    try:
        with urllib.request.urlopen(request, timeout=READ_TIMEOUT) as answer:
            data = json.loads(answer.read().decode("utf-8") or "{}")
    except (urllib.error.URLError, OSError, ValueError) as exc:
        raise Unreachable("FormVFX did not answer: %s." % getattr(exc, "reason", exc))
    if "error" in data:
        raise Unreachable("FormVFX said: %s" % (data["error"].get("message") or data["error"]))
    listed = []
    seen = set()
    for done in reversed((data.get("result") or {}).get("finished") or []):
        if not isinstance(done, dict) or not done.get("ok"):
            continue
        for raw in done.get("outputs") or []:
            path = Path(str(raw)).expanduser()
            suffix = path.suffix.lower()
            kind = "video" if suffix in VIDEOS else "picture" if suffix in PICTURES and "[#" not in path.name else ""
            if not kind or str(path) in seen or not path.is_file():
                continue
            seen.add(str(path))
            listed.append({"path": str(path), "name": path.name, "kind": kind, "size": path.stat().st_size, "modified": path.stat().st_mtime})
    return {"running": True, "url": found["url"], "renders": listed[:RENDERS_LISTED]}


def send(paths: list[str], sequence: bool, label: str, fps: float = 25.0) -> dict:
    found = find()
    if not found["running"]:
        raise Unreachable("formvfx_not_running: FormVFX is not running on this computer. Open FormVFX, then send again.")
    missing = [p for p in paths if not Path(p).is_file()]
    if missing:
        raise ValueError("These files are gone: %s." % ", ".join(Path(p).name for p in missing))

    def work() -> None:
        try:
            result = _rpc(found["url"], "file.import", {"paths": paths, "sequence": sequence, "sequenceFrameRate": fps, "addToComp": True})
            events.publish({"type": "bridge", "app": "formvfx", "status": "sent", "label": label, "files": len(paths), "result": result})
        except Unreachable as exc:
            events.publish({"type": "bridge", "app": "formvfx", "status": "failed", "label": label, "error": str(exc)})

    threading.Thread(target=work, name="formvfx-send", daemon=True).start()
    events.publish({"type": "bridge", "app": "formvfx", "status": "asking", "label": label, "files": len(paths)})
    return {"app": "formvfx", "url": found["url"], "status": "asking", "files": len(paths), "note": "FormVFX asks the person to allow the import; the result arrives as a bridge event."}
