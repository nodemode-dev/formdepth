from dataclasses import asdict, dataclass, fields

LIMITS = {
    "smooth": (0.0, 24.0),
    "near": (0.0, 0.99),
    "far": (0.01, 1.0),
    "gamma": (0.2, 5.0),
    "contrast": (-99.0, 99.0),
    "brightness": (-100.0, 100.0),
    "levels": (0.0, 256.0),
}


@dataclass
class Settings:
    smooth: float = 0.0
    near: float = 0.0
    far: float = 1.0
    gamma: float = 1.0
    contrast: float = 0.0
    brightness: float = 0.0
    levels: float = 0.0
    invert: bool = False

    @classmethod
    def of(cls, given) -> "Settings":
        if not given:
            return cls()
        if not isinstance(given, dict):
            raise ValueError("Depth settings are an object of smooth, near, far, gamma, contrast, brightness, levels and invert.")
        known = {f.name for f in fields(cls)}
        extra = sorted(set(given) - known)
        if extra:
            raise ValueError("Depth settings take no %s." % ", ".join(extra))
        out = cls()
        for name, value in given.items():
            if name == "invert":
                out.invert = bool(value)
                continue
            if isinstance(value, bool) or not isinstance(value, (int, float)):
                raise ValueError("%s is a number." % name)
            low, high = LIMITS[name]
            if not low <= float(value) <= high:
                raise ValueError("%s is from %g to %g, not %g." % (name, low, high, value))
            setattr(out, name, float(value))
        if out.far - out.near < 0.01:
            raise ValueError("far must be at least 0.01 above near.")
        return out

    def plain(self) -> bool:
        return self == Settings()

    def entry(self) -> dict:
        return asdict(self)


def smooth(unit, radius: float):
    import cv2
    import numpy as np

    if radius <= 0:
        return unit
    size = int(round(radius)) * 2 + 1
    return cv2.bilateralFilter(unit.astype(np.float32), size, 0.08, radius).clip(0.0, 1.0)


def tone(unit, s: Settings):
    import numpy as np

    v = np.clip((unit - s.near) / (s.far - s.near), 0.0, 1.0)
    if s.gamma != 1.0:
        v = np.power(v, 1.0 / s.gamma)
    if s.contrast:
        k = s.contrast / 100.0
        v = np.clip((v - 0.5) * ((1.0 + k) / (1.0 - k)) + 0.5, 0.0, 1.0)
    if s.brightness:
        v = np.clip(v + s.brightness / 200.0, 0.0, 1.0)
    if s.levels >= 2:
        n = round(s.levels) - 1
        v = np.round(v * n) / n
    if s.invert:
        v = 1.0 - v
    return v.astype(np.float32)


def apply(unit, s: Settings):
    if s.plain():
        return unit
    return tone(smooth(unit, s.smooth), s)
