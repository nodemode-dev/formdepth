from dataclasses import dataclass

MAX_GROW = 64
MAX_FEATHER = 64.0


@dataclass(frozen=True)
class Shape:
    invert: bool = False
    grow: int = 0
    feather: float = 0.0

    @staticmethod
    def of(raw: dict | None) -> "Shape":
        raw = raw or {}
        grow = int(round(float(raw.get("grow") or 0)))
        feather = float(raw.get("feather") or 0.0)
        if not -MAX_GROW <= grow <= MAX_GROW:
            raise ValueError("grow is from %d to %d pixels, not %d." % (-MAX_GROW, MAX_GROW, grow))
        if not 0.0 <= feather <= MAX_FEATHER:
            raise ValueError("feather is from 0 to %g pixels, not %g." % (MAX_FEATHER, feather))
        return Shape(bool(raw.get("invert")), grow, feather)

    def entry(self) -> dict:
        return {"invert": self.invert, "grow": self.grow, "feather": self.feather}


def alpha(mask, shape: Shape):
    import cv2
    import numpy as np

    plane = (np.asarray(mask) > 0).astype(np.uint8) * 255
    if shape.grow:
        size = 2 * abs(shape.grow) + 1
        kernel = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (size, size))
        plane = cv2.dilate(plane, kernel) if shape.grow > 0 else cv2.erode(plane, kernel)
    if shape.invert:
        plane = 255 - plane
    if shape.feather > 0:
        plane = cv2.GaussianBlur(plane, (0, 0), sigmaX=shape.feather / 2.0)
    return plane


def weight(alpha_plane):
    import numpy as np

    return np.asarray(alpha_plane, dtype=np.float32) / 255.0
