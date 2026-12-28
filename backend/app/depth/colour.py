import threading

STOPS = 256
SWATCH = 16
DEFAULT = "gray"
FAVOURITES = (
    "Spectral", "terrain", "viridis", "plasma", "inferno", "magma", "cividis", "twilight", "rainbow", "gist_rainbow",
    "gist_ncar", "gist_earth", "turbo", "jet", "afmhot", "copper", "seismic", "hsv", "brg",
)
_lock = threading.Lock()
_luts: dict = {}
_twins: dict[str, str] = {}


def _build() -> dict:
    import matplotlib
    import numpy as np

    seen: dict[bytes, str] = {}
    out: dict = {}
    ramp = np.linspace(0.0, 1.0, STOPS)
    for name in sorted(matplotlib.colormaps, key=str.lower):
        if name.endswith("_r"):
            continue
        lut = np.round(matplotlib.colormaps[name](ramp)[:, :3] * 255.0).astype(np.uint8)
        key = lut.tobytes()
        if key in seen:
            _twins.update({name: seen[key], name + "_r": seen[key] + "_r"})
            continue
        seen[key] = name
        out[name] = lut
        out[name + "_r"] = lut[::-1].copy()
    return out


def luts() -> dict:
    with _lock:
        if not _luts:
            _luts.update(_build())
        return _luts


def names() -> list[str]:
    return list(luts())


def lut(name: str):
    known = luts()
    table = known.get(_twins.get(name, name))
    if table is None:
        raise ValueError("There is no colour map %s. depth.colour_maps lists them." % name)
    return table


def apply(unit, name: str):
    import numpy as np

    index = np.clip(np.round(unit * (STOPS - 1)), 0, STOPS - 1).astype(np.intp)
    return lut(name)[index]


def group_of(name: str) -> str:
    return "default" if name.removesuffix("_r") in FAVOURITES else "full"


def swatches() -> list[dict]:
    out = []
    for name, table in luts().items():
        picks = table[[round(i * (STOPS - 1) / (SWATCH - 1)) for i in range(SWATCH)]]
        out.append({"name": name, "group": group_of(name), "stops": ["#%02x%02x%02x" % tuple(int(c) for c in rgb) for rgb in picks]})
    return out


def default_names() -> list[str]:
    known = luts()
    return [n for n in FAVOURITES if n in known]
