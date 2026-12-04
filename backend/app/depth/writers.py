import os
from pathlib import Path

FORMATS = ("png16", "png8", "tiff32", "exr", "colour")
SUFFIX = {"png16": ".png", "png8": ".png", "tiff32": ".tiff", "exr": ".exr", "colour": ".png"}


def _put(target: Path, data: bytes) -> Path:
    target.parent.mkdir(parents=True, exist_ok=True)
    temp = target.with_name(target.name + ".part")
    with open(temp, "wb") as out:
        out.write(data)
    os.replace(temp, target)
    return target


def _encode(suffix: str, image) -> bytes:
    import cv2

    ok, data = cv2.imencode(suffix, image)
    if not ok:
        raise ValueError("OpenCV could not encode a %s file." % suffix)
    return data.tobytes()


def png16(target: Path, unit) -> Path:
    import numpy as np

    return _put(target, _encode(".png", np.round(unit * 65535.0).astype(np.uint16)))


def png8(target: Path, unit) -> Path:
    import numpy as np

    return _put(target, _encode(".png", np.round(unit * 255.0).astype(np.uint8)))


def tiff32(target: Path, unit) -> Path:
    import numpy as np

    return _put(target, _encode(".tiff", np.ascontiguousarray(unit, dtype=np.float32)))


def exr(target: Path, raw) -> Path:
    from app.depth import exr as openexr

    return _put(target, openexr.encode(raw))


def colour(target: Path, unit, name: str, alpha=None) -> Path:
    import cv2
    import numpy as np

    from app.depth import colour as maps

    bgr = cv2.cvtColor(maps.apply(unit, name), cv2.COLOR_RGB2BGR)
    if alpha is not None:
        bgr = np.dstack([bgr, np.round(np.clip(alpha, 0.0, 1.0) * 255.0).astype(np.uint8)])
    return _put(target, _encode(".png", bgr))


def normal_png(target: Path, rgb, bits: int = 16) -> Path:
    import cv2
    import numpy as np

    peak, kind = (65535.0, np.uint16) if bits == 16 else (255.0, np.uint8)
    return _put(target, _encode(".png", cv2.cvtColor(np.round(rgb * peak).astype(kind), cv2.COLOR_RGB2BGR)))


def alpha_png(target: Path, weight) -> Path:
    import numpy as np

    return _put(target, _encode(".png", np.round(np.clip(weight, 0.0, 1.0) * 255.0).astype(np.uint8)))


def write(fmt: str, target: Path, unit, raw=None, cmap: str = "", alpha=None) -> Path:
    if fmt not in FORMATS:
        raise ValueError("FormDepth writes %s, not %s." % (", ".join(FORMATS), fmt))
    if fmt == "colour":
        return colour(Path(target), unit, cmap or "Spectral_r", alpha)
    if fmt == "exr":
        return exr(Path(target), unit if raw is None else raw)
    return globals()[fmt](Path(target), unit)
