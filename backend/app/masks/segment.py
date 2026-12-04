import os
import threading
import time
from collections import OrderedDict
from pathlib import Path

from app.models import catalogue, store
from app.masks.refine import Shape, alpha

KEEP = 4
RECOMMENDED_FROM = 12 * 1024 ** 3
PICTURE_MODELS = ("sam21-base-plus", "sam21-tiny")
MAX_POINTS = 32
NAME_MAX = 60

_lock = threading.RLock()
_sessions: dict = {"id": None, "sam": None}
_encoded: "OrderedDict[str, dict]" = OrderedDict()


class MaskError(ValueError):
    pass


def total_memory() -> int:
    try:
        return int(os.sysconf("SC_PAGE_SIZE")) * int(os.sysconf("SC_PHYS_PAGES"))
    except (ValueError, OSError, AttributeError):
        pass
    try:
        import ctypes

        class Status(ctypes.Structure):
            _fields_ = [("dwLength", ctypes.c_ulong), ("dwMemoryLoad", ctypes.c_ulong), ("ullTotalPhys", ctypes.c_ulonglong), ("ullAvailPhys", ctypes.c_ulonglong),
                        ("ullTotalPageFile", ctypes.c_ulonglong), ("ullAvailPageFile", ctypes.c_ulonglong), ("ullTotalVirtual", ctypes.c_ulonglong),
                        ("ullAvailVirtual", ctypes.c_ulonglong), ("ullAvailExtendedVirtual", ctypes.c_ulonglong)]

        status = Status()
        status.dwLength = ctypes.sizeof(Status)
        ctypes.windll.kernel32.GlobalMemoryStatusEx(ctypes.byref(status))
        return int(status.ullTotalPhys)
    except Exception:
        return 0


def default_model() -> str:
    installed = [m for m in PICTURE_MODELS if store.installed(catalogue.find(m))]
    if "sam21-base-plus" in installed and total_memory() >= RECOMMENDED_FROM:
        return "sam21-base-plus"
    if "sam21-tiny" in installed:
        return "sam21-tiny"
    return installed[0] if installed else "sam21-tiny"


def _sam(model_id: str):
    from app.depth import service

    try:
        model = service.check(model_id or default_model(), task=catalogue.MASK)
    except service.Refused as exc:
        raise MaskError(str(exc))
    if model.runner != "sam-onnx":
        raise MaskError("%s follows masks through a video; pictures are masked with %s." % (model.title, " or ".join(catalogue.find(m).title for m in PICTURE_MODELS)))
    if _sessions["id"] != model.id:
        from app.masks.onnx_sam import OnnxSam

        _sessions["id"], _sessions["sam"] = None, None
        _encoded.clear()
        _sessions["sam"] = OnnxSam(model)
        _sessions["id"] = model.id
    return _sessions["sam"]


def source_path(item_id: str, frame: int) -> Path:
    from app.project.store import project
    from app.video import frames

    entry = project().item(item_id)
    if entry.get("kind") == "video":
        last = int(entry.get("frames") or 0) - 1
        if not 0 <= frame <= last:
            raise MaskError("%s has frames 0 to %d, not %d." % (entry["name"], last, frame))
        return frames.frame_path(project().item_dir(item_id), frame)
    if frame not in (-1, 0):
        raise MaskError("%s is a picture; leave frame out." % entry["name"])
    return project().source(item_id)


def _rgb(path: Path):
    from app.depth import images

    if path.suffix.lower() in images.EXTENSIONS:
        return images.read(path).rgb
    raise MaskError("%s cannot be read as a picture." % path.name)


def encode(item_id: str, frame: int = -1, model_id: str = "") -> dict:
    with _lock:
        sam = _sam(model_id)
        key = "%s:%s:%d" % (sam.model.id, item_id, frame)
        known = _encoded.get(key)
        if known is not None:
            _encoded.move_to_end(key)
            return known
        made = sam.encode(_rgb(source_path(item_id, frame)))
        made["key"] = key
        _encoded[key] = made
        while len(_encoded) > KEEP:
            _encoded.popitem(last=False)
        return made


def is_encoded(item_id: str, frame: int = -1, model_id: str = "") -> bool:
    with _lock:
        return "%s:%s:%d" % (model_id or _sessions["id"] or default_model(), item_id, frame) in _encoded


def clean_points(points) -> list[tuple[float, float, bool]]:
    out = []
    for p in points or []:
        if not isinstance(p, (list, tuple)) or len(p) < 2:
            raise MaskError("Each point is [x, y] or [x, y, keep], in the picture's pixels.")
        out.append((float(p[0]), float(p[1]), bool(p[2]) if len(p) > 2 else True))
    if len(out) > MAX_POINTS:
        raise MaskError("A mask takes up to %d points." % MAX_POINTS)
    return out


def clean_box(box):
    if box in (None, "", []):
        return None
    if not isinstance(box, (list, tuple)) or len(box) != 4:
        raise MaskError("A box is [x0, y0, x1, y1] in the picture's pixels.")
    x0, y0, x1, y1 = (float(v) for v in box)
    return (min(x0, x1), min(y0, y1), max(x0, x1), max(y0, y1))


def select(item_id: str, points, box=None, frame: int = -1, model_id: str = ""):
    pts = clean_points(points)
    rect = clean_box(box)
    if not pts and rect is None:
        raise MaskError("Click on what to keep, or drag a box round it.")
    with _lock:
        encoded = encode(item_id, frame, model_id)
        width, height = encoded["size"]
        for x, y, _ in pts:
            if not (0 <= x < width and 0 <= y < height):
                raise MaskError("The point %g, %g is outside the %d by %d picture." % (x, y, width, height))
        started = time.monotonic()
        mask, score = _sessions["sam"].decode(encoded, pts, rect)
        return mask, score, time.monotonic() - started


def png(plane) -> bytes:
    import cv2

    ok, data = cv2.imencode(".png", plane)
    if not ok:
        raise MaskError("The mask could not be written.")
    return data.tobytes()


def write(folder: Path, mask, shape: Shape) -> dict:
    import numpy as np

    folder.mkdir(parents=True, exist_ok=True)
    files = {"mask": folder / "mask.png", "alpha": folder / "alpha.png"}
    raw = (np.asarray(mask) > 0).astype(np.uint8) * 255
    for name, plane in (("mask", raw), ("alpha", alpha(raw, shape))):
        temp = files[name].with_name(files[name].name + ".part")
        temp.write_bytes(png(plane))
        os.replace(temp, files[name])
    return {k: str(v) for k, v in files.items()}


def clean_name(name: str, fallback: str) -> str:
    text = " ".join(str(name or "").split())[:NAME_MAX]
    return text or fallback


def make(item_id: str, points, box=None, frame: int = -1, model_id: str = "", name: str = "", shape: dict | None = None, mask_id: str = "") -> dict:
    from app.project.store import project

    look = Shape.of(shape)
    mask, score, seconds = select(item_id, points, box, frame, model_id)
    store_ = project()
    mid = mask_id or store_.new_mask_id()
    if mask_id:
        import shutil

        shutil.rmtree(store_.mask_dir(item_id) / mid / "track", ignore_errors=True)
    count = len(store_.snapshot()["masks"].get(item_id, []))
    files = write(store_.mask_dir(item_id) / mid, mask, look)
    record = {
        "id": mid,
        "name": clean_name(name, "Mask %d" % (count + 1)),
        "model": _sessions["id"],
        "frame": frame,
        "points": [[x, y, keep] for x, y, keep in clean_points(points)],
        "box": list(clean_box(box)) if clean_box(box) else None,
        "score": round(score, 4),
        "seconds": round(seconds, 3),
        "size": [int(mask.shape[1]), int(mask.shape[0])],
        "area": round(float(mask.mean()), 4),
        "files": files,
        "at": time.strftime("%Y-%m-%dT%H:%M:%S"),
        **look.entry(),
    }
    return store_.put_mask(item_id, record)


def reshape(item_id: str, mask_id: str, shape: dict | None = None, name: str | None = None) -> dict:
    import cv2

    from app.project.store import project

    store_ = project()
    record = store_.mask(item_id, mask_id)
    merged = {k: record.get(k) for k in ("invert", "grow", "feather")}
    merged.update({k: v for k, v in (shape or {}).items() if v is not None})
    look = Shape.of(merged)
    raw = cv2.imread(record["files"]["mask"], cv2.IMREAD_GRAYSCALE)
    if raw is None:
        raise MaskError("The mask's file is gone; make the mask again.")
    target = Path(record["files"]["alpha"])
    temp = target.with_name(target.name + ".part")
    temp.write_bytes(png(alpha(raw, look)))
    os.replace(temp, target)
    from app.masks import track

    track.reshape_track(record, look)
    record.update(look.entry())
    if name is not None:
        record["name"] = clean_name(name, record["name"])
    return store_.put_mask(item_id, record)
