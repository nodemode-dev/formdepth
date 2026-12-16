"""FormDepth's own stand-in for the few OpenCV calls its picture paths make, for Android, where OpenCV has no build.

formdepth_android.py appends this folder to sys.path on Android only; the desktop never sees it. Built on numpy and
Pillow. Resizing, reading and writing match OpenCV's results closely; the blurs are three box passes, the edge-keeping
smoothing a bilateral filter sampled at intensity levels, and grow and shrink use a square, not an ellipse.
"""
import io
import struct
import zlib

INTER_NEAREST, INTER_LINEAR, INTER_CUBIC, INTER_AREA = 0, 1, 2, 3
IMREAD_UNCHANGED, IMREAD_GRAYSCALE, IMREAD_COLOR = -1, 0, 1
COLOR_BGR2RGB, COLOR_RGB2BGR, COLOR_GRAY2BGR, COLOR_GRAY2RGB, COLOR_BGR2GRAY, COLOR_RGB2GRAY = 4, 5, 8, 9, 6, 7
IMWRITE_JPEG_QUALITY = 1
MORPH_ELLIPSE = 2
__version__ = "formdepth-android"


def _np():
    import numpy

    return numpy


def _filter(interpolation):
    from PIL import Image

    return {INTER_NEAREST: Image.NEAREST, INTER_CUBIC: Image.BICUBIC, INTER_AREA: Image.BOX}.get(interpolation, Image.BILINEAR)


def resize(src, dsize, interpolation=INTER_LINEAR):
    from PIL import Image

    np = _np()
    a = np.asarray(src)
    width, height = int(dsize[0]), int(dsize[1])
    planes = a[..., None] if a.ndim == 2 else a
    out = np.empty((height, width, planes.shape[2]), dtype=np.float32)
    for c in range(planes.shape[2]):
        image = Image.fromarray(np.ascontiguousarray(planes[..., c], dtype=np.float32), "F")
        out[..., c] = np.asarray(image.resize((width, height), _filter(interpolation)), dtype=np.float32)
    if a.dtype != np.float32 and np.issubdtype(a.dtype, np.integer):
        info = np.iinfo(a.dtype)
        out = np.clip(np.round(out), info.min, info.max)
    out = out.astype(a.dtype, copy=False)
    return out[..., 0] if a.ndim == 2 else out


def cvtColor(src, code):
    np = _np()
    a = np.asarray(src)
    if code in (COLOR_BGR2RGB, COLOR_RGB2BGR):
        return np.ascontiguousarray(a[..., [2, 1, 0, 3]] if a.shape[2] == 4 else a[..., ::-1])
    if code in (COLOR_GRAY2BGR, COLOR_GRAY2RGB):
        return np.repeat(a[..., None], 3, axis=2)
    if code in (COLOR_BGR2GRAY, COLOR_RGB2GRAY):
        rgb = a[..., ::-1] if code == COLOR_BGR2GRAY else a
        grey = rgb[..., 0] * 0.299 + rgb[..., 1] * 0.587 + rgb[..., 2] * 0.114
        return np.round(grey).astype(a.dtype) if np.issubdtype(a.dtype, np.integer) else grey.astype(a.dtype)
    raise ValueError("FormDepth for Android converts BGR, RGB and grey only")


def _chunk(kind: bytes, data: bytes) -> bytes:
    return struct.pack(">I", len(data)) + kind + data + struct.pack(">I", zlib.crc32(kind + data) & 0xFFFFFFFF)


def _png(a) -> bytes:
    np = _np()
    channels = 1 if a.ndim == 2 else a.shape[2]
    if a.dtype not in (np.uint8, np.uint16) or channels not in (1, 3, 4):
        raise ValueError("FormDepth for Android writes 8 and 16-bit grey, RGB and RGBA PNG files")
    if channels >= 3:
        a = cvtColor(a, COLOR_BGR2RGB)
    depth = 16 if a.dtype == np.uint16 else 8
    rows = np.ascontiguousarray(a.astype(">u2") if depth == 16 else a).reshape(a.shape[0], -1).view(np.uint8)
    raw = np.hstack([np.zeros((rows.shape[0], 1), np.uint8), rows]).tobytes()
    head = struct.pack(">IIBBBBB", a.shape[1], a.shape[0], depth, {1: 0, 3: 2, 4: 6}[channels], 0, 0, 0)
    return b"\x89PNG\r\n\x1a\n" + _chunk(b"IHDR", head) + _chunk(b"IDAT", zlib.compress(raw, 6)) + _chunk(b"IEND", b"")


def imencode(ext, img, params=None):
    from PIL import Image

    np = _np()
    a = np.asarray(img)
    kind = ext.lower()
    if kind == ".png":
        data = _png(a)
    else:
        out = io.BytesIO()
        if kind in (".jpg", ".jpeg"):
            quality = int(params[1]) if params and len(params) > 1 and params[0] == IMWRITE_JPEG_QUALITY else 95
            Image.fromarray(cvtColor(a, COLOR_BGR2RGB) if a.ndim == 3 else a).save(out, "JPEG", quality=quality)
        elif kind in (".tif", ".tiff"):
            Image.fromarray(np.ascontiguousarray(a, dtype=np.float32), "F").save(out, "TIFF")
        else:
            raise ValueError("FormDepth for Android writes PNG, JPEG and TIFF, not %s" % ext)
        data = out.getvalue()
    return True, np.frombuffer(data, dtype=np.uint8)


def imread(path, flags=IMREAD_COLOR):
    from PIL import Image

    np = _np()
    try:
        with Image.open(path) as opened:
            opened.load()
            image = opened.copy()
    except OSError:
        return None
    if flags == IMREAD_GRAYSCALE:
        return np.asarray(image.convert("L"))
    if flags == IMREAD_COLOR:
        return cvtColor(np.asarray(image.convert("RGB")), COLOR_RGB2BGR)
    a = np.asarray(image)
    if image.mode in ("I;16", "I;16B", "I;16L", "I"):
        return np.clip(a, 0, 65535).astype(np.uint16)
    if a.ndim == 3:
        return cvtColor(a, COLOR_RGB2BGR)
    return a


def _box(a, radius: int, axis: int):
    np = _np()
    if radius <= 0:
        return a
    pad = [(0, 0)] * a.ndim
    pad[axis] = (radius + 1, radius)
    total = np.cumsum(np.pad(a, pad, mode="edge"), axis=axis, dtype=np.float64)
    upper = np.take(total, np.arange(2 * radius + 1, total.shape[axis]), axis=axis)
    lower = np.take(total, np.arange(0, total.shape[axis] - 2 * radius - 1), axis=axis)
    return ((upper - lower) / (2 * radius + 1)).astype(np.float32)


def _gauss(a, sigma: float):
    np = _np()
    out = np.asarray(a, dtype=np.float32)
    if sigma <= 0:
        return out
    radius = max(0, int(round((np.sqrt(12.0 * sigma * sigma / 3.0 + 1.0) - 1.0) / 2.0)))
    for _ in range(3):
        out = _box(_box(out, radius, 0), radius, 1)
    return out


def GaussianBlur(src, ksize, sigmaX=0.0, sigmaY=0.0):
    np = _np()
    a = np.asarray(src)
    sigma = float(sigmaX) if sigmaX else 0.3 * ((max(ksize) - 1) * 0.5 - 1) + 0.8
    out = _gauss(a, sigma)
    if np.issubdtype(a.dtype, np.integer):
        out = np.clip(np.round(out), np.iinfo(a.dtype).min, np.iinfo(a.dtype).max)
    return out.astype(a.dtype)


def bilateralFilter(src, d, sigmaColor, sigmaSpace):
    np = _np()
    a = np.asarray(src, dtype=np.float32)
    low, high = float(a.min()), float(a.max())
    if high - low <= 1e-9:
        return a.copy()
    step = max(float(sigmaColor), 1e-3)
    levels = np.arange(low, high + step, step, dtype=np.float32)
    sigma = float(sigmaSpace) if sigmaSpace > 0 else max(1.0, d / 2.0)
    out = np.zeros_like(a)
    for level in levels:
        w = np.exp(-0.5 * ((a - level) / step) ** 2).astype(np.float32)
        smooth = _gauss(w * a, sigma) / np.maximum(_gauss(w, sigma), 1e-6)
        out += np.clip(1.0 - np.abs(a - level) / step, 0.0, 1.0) * smooth
    return out


def getStructuringElement(shape, ksize):
    np = _np()
    return np.ones((int(ksize[1]), int(ksize[0])), np.uint8)


def _morph(src, kernel, grow: bool):
    from PIL import Image, ImageFilter

    np = _np()
    size = int(max(np.asarray(kernel).shape)) | 1
    image = Image.fromarray(np.asarray(src, dtype=np.uint8))
    while size > 1:
        part = min(size, 101) | 1
        image = image.filter(ImageFilter.MaxFilter(part) if grow else ImageFilter.MinFilter(part))
        size -= part - 1
    return np.asarray(image)


def dilate(src, kernel):
    return _morph(src, kernel, True)


def erode(src, kernel):
    return _morph(src, kernel, False)
