import time
from pathlib import Path

from app.depth import adjust, colour, service, writers
from app.depth.result import DepthResult
from app.project.store import ProjectError, project

FOLDER = "developed"
MAPS = "maps"


def _result(item_id: str, result_id: str) -> tuple[dict, dict]:
    store = project()
    entry = store.item(item_id)
    made = store.snapshot()["results"].get(item_id, [])
    found = next((r for r in made if r["id"] == result_id), None)
    if found is None:
        raise ProjectError("Item %s has no result %s. project.list gives each item's results." % (item_id, result_id))
    if not found.get("raw") or not Path(found["raw"]).is_file():
        raise ProjectError("%s of %s was made before raw values were kept; make it again with depth.run, then develop it." % (result_id, entry["name"]))
    return entry, found


def load(found: dict) -> DepthResult:
    import numpy as np

    values = np.load(found["raw"]).astype(np.float32)
    loaded = DepthResult(values, found["kind"], found["model"], int(found.get("inputSize") or 0), extra=dict(found.get("extra") or {}))
    if found.get("normals") and Path(found["normals"]).is_file():
        loaded.normals = np.load(found["normals"]).astype(np.float32)
    return loaded


def render(item_id: str, result_id: str, settings: adjust.Settings, formats, cmap: str, maps: str = "", mask: str = "", mask_mode: str = "subject", fit: bool = False) -> dict:
    entry, found = _result(item_id, result_id)
    unknown = [f for f in formats if f not in writers.FORMATS]
    if unknown:
        raise ValueError("FormDepth writes %s, not %s." % (", ".join(writers.FORMATS), ", ".join(unknown)))
    if cmap:
        colour.lut(cmap)
    result = load(found)
    near_white = bool(found.get("nearWhite", True))
    from app.masks import apply as masking

    cut = masking.cut_for(item_id, mask, mask_mode, fit, result.size)
    folder = Path(found["raw"]).parent / FOLDER
    if cut is not None:
        folder = folder / ("%s-%s" % (mask, mask_mode))
    stem = Path(entry["name"]).stem or item_id
    started = time.monotonic()
    written = service.write_all(result, folder, stem, formats, cmap, near_white, settings, keep_raw=False, cut=cut)
    names = colour.default_names() if maps == "default" else [n for n in colour.names() if not n.endswith("_r")] if maps == "full" else []
    if names:
        from app.depth import normalise

        unit, _ = normalise.unit(result, near_white)
        if cut is not None and cut.fit:
            unit = masking.fit_unit(unit, cut)
        shaped = adjust.apply(unit, settings)
        for name in names:
            target = folder / MAPS / ("%s_depth_%s.png" % (stem, name))
            written["files"]["map:" + name] = str(writers.colour(target, shaped, name, cut.weight if cut is not None else None))
    developed = {"files": written["files"], "settings": settings.entry(), "colourMap": cmap, "maps": maps, "at": time.strftime("%Y-%m-%dT%H:%M:%S%z"), "seconds": round(time.monotonic() - started, 3)}
    if cut is not None:
        developed["cut"] = cut.entry()
    updated = dict(found)
    updated["developed"] = developed
    project().add_result(item_id, updated)
    return {"item": item_id, "result": result_id, "developed": developed}
