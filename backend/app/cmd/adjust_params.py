from app.cmd.registry import Param

PARAMS = (
    Param("smooth", "number", "Smoothing radius in pixels that keeps edges, 0 to 24. Default 0.", False),
    Param("near", "number", "The part of the 0..1 map that becomes black after clipping, 0 to 0.99. Default 0.", False),
    Param("far", "number", "The part that becomes white, 0.01 to 1, at least 0.01 above near. Default 1.", False),
    Param("gamma", "number", "0.2 to 5; above 1 lifts the middle. Default 1.", False),
    Param("contrast", "number", "-99 to 99. Default 0.", False),
    Param("brightness", "number", "-100 to 100. Default 0.", False),
    Param("levels", "number", "0 for smooth, or 2 to 256 steps. Default 0.", False),
    Param("invert", "boolean", "Swap near and far after the other steps. Default false.", False),
)
NAMES = tuple(p.name for p in PARAMS)


def split(given: dict) -> tuple[dict, dict]:
    settings = {k: v for k, v in given.items() if k in NAMES}
    rest = {k: v for k, v in given.items() if k not in NAMES}
    return settings, rest
