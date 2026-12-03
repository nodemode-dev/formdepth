import os
from pathlib import Path

FORMATS = ("png16", "png8", "tiff32")
SUFFIX = {"png16": ".png", "png8": ".png", "tiff32": ".tiff"}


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


def write(fmt: str, target: Path, unit, raw=None) -> Path:
    if fmt not in FORMATS:
        raise ValueError("FormDepth writes %s, not %s." % (", ".join(FORMATS), fmt))
    return globals()[fmt](Path(target), unit)
