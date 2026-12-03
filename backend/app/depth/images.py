from pathlib import Path

EXTENSIONS = (".png", ".jpg", ".jpeg", ".webp", ".bmp", ".tif", ".tiff")
MAX_SIDE = 16384
FOCAL_35MM = 0xA405


class Picture:
    def __init__(self, rgb, focal_px: float | None, source: Path) -> None:
        self.rgb = rgb
        self.focal_px = focal_px
        self.source = source

    @property
    def size(self) -> tuple[int, int]:
        return self.rgb.shape[1], self.rgb.shape[0]


def read(path) -> Picture:
    import numpy as np
    from PIL import Image, ImageOps

    source = Path(path)
    if source.suffix.lower() not in EXTENSIONS:
        raise ValueError("%s is not a picture FormDepth reads (%s)." % (source.name, ", ".join(EXTENSIONS)))
    try:
        with Image.open(source) as opened:
            opened.load()
            focal = _focal(opened)
            upright = ImageOps.exif_transpose(opened)
            if upright.mode in ("I;16", "I;16B", "I;16L", "I"):
                wide = np.asarray(upright, dtype=np.float32)
                peak = float(wide.max()) or 1.0
                gray = np.clip(wide / peak * 255.0, 0, 255).astype(np.uint8)
                rgb = np.stack([gray] * 3, axis=-1)
            else:
                rgb = np.asarray(upright.convert("RGB"), dtype=np.uint8)
    except FileNotFoundError:
        raise ValueError("There is no file %s." % source)
    except OSError as exc:
        raise ValueError("%s could not be read as a picture: %s." % (source.name, exc))
    height, width = rgb.shape[:2]
    if max(width, height) > MAX_SIDE:
        raise ValueError("%s is %d by %d; FormDepth reads pictures up to %d on a side." % (source.name, width, height, MAX_SIDE))
    if focal is not None:
        focal *= max(width, height) / 36.0
    return Picture(np.ascontiguousarray(rgb), focal, source)


def _focal(image) -> float | None:
    try:
        exif = image.getexif().get_ifd(0x8769)
    except Exception:
        return None
    value = exif.get(FOCAL_35MM) if exif else None
    try:
        value = float(value)
    except (TypeError, ValueError):
        return None
    return value if value > 0 else None
