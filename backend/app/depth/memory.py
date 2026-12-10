import os
import re
import subprocess
import sys

from app.depth.result import lower_bound

GB = 1024 ** 3
PATCH = 14
HEADS = {"vits": 6, "vitb": 12, "vitl": 16, "vitg": 24}
SIZES = {"small": "vits", "base": "vitb", "large": "vitl", "giant": "vitg", "nested": "vitg"}
SHARE_OF_TOTAL = 0.6
SHARE_OF_FREE = 0.85
VIDEO_WINDOW = 32
MOGE_MAX_TOKENS = 3600


class TooLarge(ValueError):
    pass


def guarded() -> bool:
    return os.environ.get("FORMDEPTH_MEMORY_GUARD", "").strip().lower() not in ("off", "0", "no")


def total_bytes() -> int | None:
    if sys.platform.startswith("win"):
        return _windows()[0]
    try:
        return int(os.sysconf("SC_PAGE_SIZE")) * int(os.sysconf("SC_PHYS_PAGES"))
    except (ValueError, OSError, AttributeError):
        return None


def free_bytes() -> int | None:
    if sys.platform.startswith("win"):
        return _windows()[1]
    if sys.platform == "darwin":
        return _mac_free()
    try:
        with open("/proc/meminfo", encoding="ascii") as fh:
            for line in fh:
                if line.startswith("MemAvailable:"):
                    return int(line.split()[1]) * 1024
    except OSError:
        return None
    return None


def _mac_free() -> int | None:
    try:
        text = subprocess.run(["vm_stat"], capture_output=True, text=True, timeout=2).stdout
    except (OSError, subprocess.SubprocessError):
        return None
    size = re.search(r"page size of (\d+) bytes", text)
    if not size:
        return None
    pages = 0
    for name in ("Pages free", "Pages inactive", "Pages speculative", "Pages purgeable"):
        found = re.search(r"%s:\s+(\d+)" % name, text)
        if found:
            pages += int(found.group(1))
    return pages * int(size.group(1))


def _windows() -> tuple[int | None, int | None]:
    import ctypes

    class Status(ctypes.Structure):
        _fields_ = [("length", ctypes.c_ulong), ("load", ctypes.c_ulong), ("total", ctypes.c_ulonglong), ("free", ctypes.c_ulonglong),
                    ("page_total", ctypes.c_ulonglong), ("page_free", ctypes.c_ulonglong), ("virtual_total", ctypes.c_ulonglong),
                    ("virtual_free", ctypes.c_ulonglong), ("extended", ctypes.c_ulonglong)]

    status = Status()
    status.length = ctypes.sizeof(Status)
    try:
        if ctypes.windll.kernel32.GlobalMemoryStatusEx(ctypes.byref(status)):
            return int(status.total), int(status.free)
    except (AttributeError, OSError):
        pass
    return None, None


def budget() -> tuple[int | None, int | None]:
    total = total_bytes()
    free = free_bytes()
    limits = [int(total * SHARE_OF_TOTAL)] if total else []
    if free:
        limits.append(int(free * SHARE_OF_FREE))
    return (min(limits) if limits else None), total


def device(model) -> str:
    if model.runner == "onnx":
        return "cpu"
    try:
        from app.depth.da3_runner import device_name

        return device_name()
    except ImportError:
        return "cpu"


def shared_memory(model) -> bool:
    return device(model) != "cuda"


def encoder(model) -> str:
    named = model.extra.get("encoder")
    if named in HEADS:
        return named
    for word, code in SIZES.items():
        if word in model.id:
            return code
    return "vitl"


def tokens(model, width: int, height: int, size: int) -> int:
    if model.runner == "moge":
        return MOGE_MAX_TOKENS
    if model.runner == "da3":
        long_side = max(width, height)
        return max(1, size // PATCH) * max(1, round(size * min(width, height) / long_side / PATCH))
    if model.runner == "vda":
        ratio = max(width, height) / min(width, height)
        if ratio > 1.78:
            size = round(int(size * 1.777 / ratio) / PATCH) * PATCH
    net_w, net_h = lower_bound(width, height, size, PATCH)
    return (net_w // PATCH) * (net_h // PATCH)


def picture_need(model, width: int, height: int, size: int) -> int:
    n = tokens(model, width, height, size)
    heads = HEADS[encoder(model)]
    batch = VIDEO_WINDOW if model.runner == "vda" else 1
    element = 2 if model.runner == "vda" and device(model) != "cpu" else 4
    attention = batch * heads * n * n * element * 2
    weights = int(model.size * 1.3)
    pictures = width * height * 4 * 6
    return attention + weights + pictures


def video_need(model, width: int, height: int, size: int, frames: int) -> int:
    return picture_need(model, width, height, size) + frames * width * height * (3 + 4 * 3)


def _gb(value: int) -> str:
    return "%.1f GB" % (value / GB)


def _spare(limit: int, total: int | None) -> str:
    return "this computer can spare about %s for it%s" % (_gb(limit), " (%s in all, less what other programs are using)" % _gb(total) if total else "")


def require_picture(model, width: int, height: int, size: int) -> None:
    if not guarded() or not shared_memory(model):
        return
    limit, total = budget()
    if limit is None:
        return
    need = picture_need(model, width, height, size)
    if need <= limit:
        return
    fits = size - PATCH
    while fits >= 140 and picture_need(model, width, height, fits) > limit:
        fits -= PATCH
    advice = "give input_size %d or less" % fits if fits >= 140 else "choose a smaller model"
    raise TooLarge("input_too_large: %s at input size %d on this %d by %d picture needs about %s, and %s. FormDepth stops here rather than let the computer run out of memory; %s, or close other programs." % (model.title, size, width, height, _gb(need), _spare(limit, total), advice))


def require_video(model, width: int, height: int, size: int, frames: int) -> None:
    if not guarded() or not shared_memory(model):
        return
    limit, total = budget()
    if limit is None:
        return
    need = video_need(model, width, height, size, frames)
    if need <= limit:
        return
    room = limit - picture_need(model, width, height, size)
    longest = room // (width * height * (3 + 4 * 3)) if room > 0 else 0
    advice = "run it in parts of %d frames or fewer with first and last" % longest if longest >= VIDEO_WINDOW else "give a smaller input_size or use a picture model, which takes one frame at a time"
    raise TooLarge("range_too_long: %s reads every frame of the range at once; %d frames of %d by %d at input size %d need about %s, and %s. FormDepth stops here rather than let the computer run out of memory; %s, or close other programs." % (model.title, frames, width, height, size, _gb(need), _spare(limit, total), advice))
