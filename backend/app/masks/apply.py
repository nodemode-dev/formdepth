from dataclasses import dataclass
from pathlib import Path

MODES = ("subject", "background")
FIT_LOW, FIT_HIGH = 0.5, 99.5


class CutError(ValueError):
    pass


@dataclass
class Cut:
    weight: object
    mode: str
    mask: str
    fit: bool

    def entry(self) -> dict:
        return {"mask": self.mask, "mode": self.mode, "fit": self.fit}


def alpha_path(record: dict, frame: int = -1) -> Path:
    track = record.get("track") or {}
    if frame >= 0 and track.get("pattern"):
        if not int(track["first"]) <= frame <= int(track["last"]):
            raise CutError("%s follows frames %d to %d, not %d." % (record["name"], track["first"], track["last"], frame))
        return Path(track["pattern"] % (frame + 1))
    if frame >= 0 and int(record.get("frame", -1)) != frame:
        raise CutError("%s was drawn on frame %d and has not been followed through the video; follow it with mask.track first." % (record["name"], record.get("frame", -1)))
    return Path(record["files"]["alpha"])


def weight_of(path: Path, size: tuple[int, int]):
    import cv2
    import numpy as np

    plane = cv2.imread(str(path), cv2.IMREAD_GRAYSCALE)
    if plane is None:
        raise CutError("The mask's file %s is gone; make the mask again." % path.name)
    width, height = size
    if plane.shape[1] != width or plane.shape[0] != height:
        plane = cv2.resize(plane, (width, height), interpolation=cv2.INTER_LINEAR)
    return plane.astype(np.float32) / 255.0


def cut_for(item_id: str, mask_id: str, mode: str, fit: bool, size: tuple[int, int], frame: int = -1) -> Cut | None:
    from app.project.store import project

    if not mask_id:
        return None
    if mode not in MODES:
        raise CutError("mask_mode is subject or background, not %s." % mode)
    record = project().mask(item_id, mask_id)
    weight = weight_of(alpha_path(record, frame), size)
    if mode == "background":
        weight = 1.0 - weight
    if float(weight.max()) <= 0.0:
        raise CutError("%s keeps nothing of the picture in %s mode." % (record["name"], mode))
    return Cut(weight, mode, mask_id, bool(fit))


def fit_unit(unit, cut: Cut):
    import numpy as np

    inside = unit[cut.weight > 0.5]
    if inside.size < 16:
        return unit
    low, high = np.percentile(inside, [FIT_LOW, FIT_HIGH])
    if high - low < 1e-6:
        return unit
    return np.clip((unit - low) / (high - low), 0.0, 1.0).astype(np.float32)


def apply_unit(unit, cut: Cut):
    import numpy as np

    return (unit * cut.weight).astype(np.float32)


def apply_raw(raw, cut: Cut):
    import numpy as np

    out = np.array(raw, dtype=np.float32, copy=True)
    out[cut.weight <= 0.0] = np.nan
    return out
