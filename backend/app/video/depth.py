import shutil
import time
from pathlib import Path

from app.depth import service
from app.depth.result import DISPARITY, METRES
from app.project.store import project
from app.video import frames

SAMPLE = 4096
SEQ = "seq"
PATTERN16 = "%06d_depth16.png"
PATTERN8 = "%06d_depth8.png"


class Stopped(Exception):
    pass


def _align(current, previous):
    import numpy as np

    flat_c = current.ravel()
    flat_p = previous.ravel()
    step = max(1, flat_c.size // SAMPLE)
    a = flat_c[::step].astype(np.float64)
    b = flat_p[::step].astype(np.float64)
    design = np.stack([a, np.ones_like(a)], axis=1)
    (scale, shift), *_ = np.linalg.lstsq(design, b, rcond=None)
    if not np.isfinite(scale) or scale <= 0:
        return current
    return (current * scale + shift).astype(np.float32)


def run(item_id: str, model_id: str, input_size: int | None, near_white: bool, temporal: float, first: int, last: int, stop, report) -> dict:
    import cv2
    import numpy as np

    from app.depth.normalise import clean

    store = project()
    entry = store.item(item_id)
    if entry.get("kind") != "video":
        raise ValueError("%s is not a video." % entry["name"])
    count = int(entry["frames"])
    first = max(0, first)
    last = count - 1 if last < 0 else min(last, count - 1)
    if first > last:
        raise ValueError("The range is frames %d to %d; %s has frames 0 to %d." % (first, last, entry["name"], count - 1))
    model = service.check(model_id)
    size = service.size_for(model, input_size)
    rid = "%s@%d" % (model_id, size)
    folder = store.item_dir(item_id) / "results" / rid.replace("@", "-")
    work = folder / "work"
    shutil.rmtree(work, ignore_errors=True)
    started = time.monotonic()
    low, high = float("inf"), float("-inf")
    kind = ""
    previous = None
    guessed = False
    whole = None
    if model.extra.get("video"):
        from app.video import vda_runner

        report(0, last - first + 1)
        service.fits(model, int(entry["width"]), int(entry["height"]), size, last - first + 1)
        paths = [frames.frame_path(store.item_dir(item_id), index) for index in range(first, last + 1)]
        whole = vda_runner.infer(model, paths, size, float(entry.get("fps") or 25))
        temporal = 0.0
    try:
        work.mkdir(parents=True)
        for n, index in enumerate(range(first, last + 1)):
            if stop.is_set():
                raise Stopped()
            if whole is not None:
                values = np.nan_to_num(whole[n], nan=0.0)
                kind = DISPARITY
            else:
                result = service.estimate(model_id, frames.frame_path(store.item_dir(item_id), index), size)
                clean(result)
                values = result.values
                kind = result.kind
                guessed = bool(result.extra.get("focalGuessed")) and "camera" not in result.extra
            if previous is not None and whole is None and (temporal > 0 or kind != METRES):
                values = _align(values, previous)
                if temporal > 0:
                    values = (1.0 - temporal) * values + temporal * previous
            previous = values
            low = min(low, float(np.percentile(values, 0.5)))
            high = max(high, float(np.percentile(values, 99.5)))
            np.save(work / ("%06d.npy" % (index + 1)), values.astype(np.float16))
            report(n + 1, last - first + 1)
        if high - low <= 1e-6:
            raise ValueError("flat_map: every frame of %s gave the same value." % entry["name"])
        seq = folder / SEQ
        shutil.rmtree(seq, ignore_errors=True)
        seq.mkdir(parents=True)
        near_high = kind == DISPARITY
        for path in sorted(work.glob("*.npy")):
            unit = np.clip((np.load(path).astype(np.float32) - low) / (high - low), 0.0, 1.0)
            if near_high != near_white:
                unit = 1.0 - unit
            number = int(path.stem)
            cv2.imwrite(str(seq / (PATTERN16 % number)), np.round(unit * 65535.0).astype(np.uint16))
            cv2.imwrite(str(seq / (PATTERN8 % number)), np.round(unit * 255.0).astype(np.uint8))
    finally:
        shutil.rmtree(work, ignore_errors=True)
    record = {
        "id": rid,
        "model": model_id,
        "video": True,
        "kind": kind,
        "unit": "metres" if kind == "metres" else "relative",
        "low": round(low, 6),
        "high": round(high, 6),
        "first": first,
        "last": last,
        "fps": entry.get("fps"),
        "temporal": temporal,
        "inputSize": size,
        "size": [entry["width"], entry["height"]],
        "nearWhite": near_white,
        "files": {"png16": str(seq / PATTERN16), "png8": str(seq / PATTERN8)},
        "preview": str(seq / PATTERN8),
        "seconds": round(time.monotonic() - started, 3),
        "at": time.strftime("%Y-%m-%dT%H:%M:%S%z"),
        **({"extra": {"focalGuessed": True}} if guessed else {}),
    }
    return store.add_result(item_id, record)
