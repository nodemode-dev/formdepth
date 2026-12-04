from app.depth.result import DISPARITY, DepthResult

FLAT = 1e-6


class FlatMap(ValueError):
    pass


def clean(result: DepthResult) -> dict:
    import numpy as np

    values = result.values
    finite = np.isfinite(values)
    bad = int(values.size - int(finite.sum()))
    if bad == values.size:
        raise FlatMap("flat_map: %s gave no finite value for this picture, so nothing was written." % result.model)
    if bad:
        fill = float(np.median(values[finite]))
        values = np.where(finite, values, fill).astype(np.float32)
        result.values = values
    low, high = float(values.min()), float(values.max())
    if high - low <= FLAT * max(abs(high), 1.0):
        raise FlatMap("flat_map: %s gave the same value (%.6g) everywhere in this picture, so nothing was written. A blank or single-colour picture does this." % (result.model, low))
    return {"low": low, "high": high, "filled": bad}


def unit(result: DepthResult, near_white: bool = True):
    import numpy as np

    stats = clean(result)
    low, high = stats["low"], stats["high"]
    scaled = (result.values - low) / (high - low)
    near_high = result.kind == DISPARITY
    if near_high != near_white:
        scaled = 1.0 - scaled
    return np.clip(scaled, 0.0, 1.0).astype(np.float32), stats
