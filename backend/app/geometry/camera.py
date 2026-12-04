import math

GUESS_35MM = 26.0
FILM_WIDTH = 36.0


def from_focal(focal_px: float, width: int, height: int, source: str) -> dict:
    fx = focal_px / width
    fy = focal_px / height
    return {
        "fx": round(fx, 6),
        "fy": round(fy, 6),
        "cx": 0.5,
        "cy": 0.5,
        "focalPx": round(focal_px, 3),
        "fovX": round(math.degrees(2 * math.atan(0.5 / fx)), 4),
        "fovY": round(math.degrees(2 * math.atan(0.5 / fy)), 4),
        "width": width,
        "height": height,
        "source": source,
    }


def guess(width: int, height: int) -> dict:
    return from_focal(max(width, height) * GUESS_35MM / FILM_WIDTH, width, height, "guess")


def of_result(found: dict, width: int, height: int, focal_px: float | None = None) -> dict:
    kept = (found.get("extra") or {}).get("camera")
    if isinstance(kept, dict) and kept.get("fx"):
        made = from_focal(float(kept["fx"]) * width, width, height, kept.get("source") or "model")
        made.update({"fy": kept["fy"], "cx": kept.get("cx", 0.5), "cy": kept.get("cy", 0.5), "fovY": kept.get("fovY", made["fovY"])})
        return made
    if focal_px:
        return from_focal(focal_px, width, height, "exif")
    return guess(width, height)


def matrix(cam: dict) -> list[list[float]]:
    w, h = cam["width"], cam["height"]
    return [[cam["fx"] * w, 0.0, cam["cx"] * w], [0.0, cam["fy"] * h, cam["cy"] * h], [0.0, 0.0, 1.0]]


def lens_mm(cam: dict, sensor_mm: float = FILM_WIDTH) -> float:
    return round(cam["fx"] * sensor_mm, 4)
