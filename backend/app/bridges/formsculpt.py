import json
import os
import time
import urllib.error
import urllib.request
from pathlib import Path

from app import __version__

DEFAULT_PORT = 8260
PROBE_TIMEOUT = 1.5
HAND_TIMEOUT = 190.0
MANIFEST = "gof.json"
TARGETS = {"blender": "glb", "unreal": "glb", "formsurface": "glb", "any": "obj"}
_OPENER = urllib.request.build_opener(urllib.request.ProxyHandler({}))


class Refused(ValueError):
    pass


def _url() -> str:
    given = os.environ.get("FORMSCULPT_URL", "").strip().rstrip("/")
    return given or "http://127.0.0.1:%d" % DEFAULT_PORT


def _call(method: str, path: str, body: dict | None = None, timeout: float = PROBE_TIMEOUT) -> dict:
    data = None if body is None else json.dumps(body).encode("utf-8")
    request = urllib.request.Request(_url() + path, data=data, method=method, headers={"Content-Type": "application/json"})
    with _OPENER.open(request, timeout=timeout) as reply:
        return json.loads(reply.read().decode("utf-8") or "{}")


def running() -> dict | None:
    try:
        found = _call("GET", "/api/gof")
    except (urllib.error.URLError, OSError, ValueError):
        return None
    return found if isinstance(found, dict) and found.get("folder") else None


def folder(given: str = "") -> tuple[Path, str]:
    if given.strip():
        return Path(given.strip()).expanduser(), "given"
    env = os.environ.get("FORMSCULPT_GOF", "").strip()
    if env:
        return Path(env).expanduser(), "FORMSCULPT_GOF"
    live = running()
    if live is not None:
        return Path(live["folder"]), "formsculpt"
    data = os.environ.get("FSC_DATA_DIR", "").strip()
    return (Path(data).expanduser() if data else Path.home() / "Formsculpt") / "GoF", "default"


def _stem(text: str) -> str:
    return "".join(c if c.isascii() and c.isalnum() else "_" for c in text)


def read_manifest(where: Path) -> dict:
    try:
        found = json.loads((where / MANIFEST).read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return {}
    return found if isinstance(found, dict) else {}


def record(where: Path, entry: dict) -> Path:
    manifest = read_manifest(where)
    objects = [o for o in manifest.get("objects", []) if isinstance(o, dict) and o.get("file") != entry["file"]]
    objects.append(entry)
    if not manifest:
        manifest = {"gof": 1, "app": "formdepth", "version": __version__, "up_axis": "y", "mm_per_unit": None}
    manifest["objects"] = objects
    target = where / MANIFEST
    temp = target.with_name(MANIFEST + ".formdepth.part")
    temp.write_text(json.dumps(manifest, indent=2) + "\n", encoding="utf-8")
    os.replace(temp, target)
    return target


def hand_to_formsurface(file: str) -> dict:
    try:
        return _call("POST", "/api/gof/formsurface", {"file": file}, timeout=HAND_TIMEOUT)
    except urllib.error.HTTPError as error:
        return {"loaded": False, "note": error.read().decode("utf-8", "replace")[:300]}
    except (urllib.error.URLError, OSError, ValueError):
        return {"loaded": False, "running": False}


def status() -> dict:
    where, source = folder()
    live = running()
    objects = read_manifest(where).get("objects", [])
    ours = [o for o in objects if isinstance(o, dict) and o.get("from") == "formdepth"]
    return {
        "folder": str(where),
        "source": source,
        "running": live is not None,
        "formsurface": (live or {}).get("formsurface"),
        "objects": len(objects),
        "sent": ours[-20:],
    }


def entry_for(name: str, file: str, fmt: str, target: str, item: str, result: str, shape, units: str) -> dict:
    sent = int(time.time())
    return {
        "id": None,
        "name": name,
        "file": file,
        "format": fmt,
        "target": target,
        "revision": sent,
        "vertices": int(shape.vertices),
        "triangles": int(len(shape.faces)),
        "sent": sent,
        "returns": False,
        "units": "m",
        "scale": 1.0,
        "from": "formdepth",
        "item": item,
        "result": result,
        "space": units,
    }
