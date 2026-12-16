import threading
from pathlib import Path

from app.depth import images, memory, normalise, runtime, writers
from app.depth.result import METRES, DepthResult
from app.models import catalogue, licences, store

LABELS = {"png16": "depth16", "png8": "depth8", "tiff32": "depth32", "exr": "depth_raw"}
MIN_SIZE = 140
MAX_SIZE = 2016
_lock = threading.Lock()
_loaded: dict = {"id": None, "runner": None}


class Refused(ValueError):
    pass


def check(model_id: str, task: str = catalogue.DEPTH):
    model = catalogue.find(model_id)
    if model is None:
        raise Refused("There is no model %s. model.list gives every id." % model_id)
    if not runtime.available(model.runner):
        raise Refused(runtime.ANDROID)
    if model.task != task:
        raise Refused("%s makes %s, not %s. model.list gives each model's task." % (model.title, "masks" if model.task == catalogue.MASK else "depth maps", "masks" if task == catalogue.MASK else "depth maps"))
    try:
        licences.require(model)
    except licences.NotAccepted as exc:
        raise Refused(str(exc))
    if not store.installed(model):
        raise Refused("model_not_installed: %s is not downloaded yet. Run model.download with id %s, or download it from the Models page." % (model.title, model.id))
    if not runtime.ready(model.runner):
        raise Refused(runtime.missing(model.runner))
    return model


def size_for(model, input_size: int | None) -> int:
    if not input_size:
        return model.input_size
    if not MIN_SIZE <= input_size <= MAX_SIZE:
        raise Refused("The input size is from %d to %d, not %d." % (MIN_SIZE, MAX_SIZE, input_size))
    return int(round(input_size / 14.0) * 14)


def _runner(model):
    if _loaded["id"] == model.id:
        return _loaded["runner"]
    _loaded["id"], _loaded["runner"] = None, None
    if model.runner == "onnx":
        from app.depth.onnx_runner import OnnxDepth as make
    elif model.runner == "v2":
        from app.depth.v2_runner import V2Depth as make
    elif model.runner == "moge":
        from app.depth.moge_runner import MogeDepth as make
    else:
        from app.depth.da3_runner import Da3Depth as make
    built = make(model)
    _loaded["id"], _loaded["runner"] = model.id, built
    return built


def unload() -> bool:
    with _lock:
        had = _loaded["id"] is not None
        _loaded["id"], _loaded["runner"] = None, None
        return had


def estimate(model_id: str, path, input_size: int | None = None) -> DepthResult:
    model = check(model_id)
    if model.extra.get("video"):
        raise Refused("%s reads videos, 32 frames at a time; give it a video, or a picture model for pictures." % model.title)
    size = size_for(model, input_size)
    picture = images.read(path)
    fits(model, picture.size[0], picture.size[1], size)
    with _lock:
        return _runner(model).infer(picture, size)


def fits(model, width: int, height: int, size: int, frames: int = 0) -> None:
    try:
        if frames:
            memory.require_video(model, width, height, size, frames)
        else:
            memory.require_picture(model, width, height, size)
    except memory.TooLarge as exc:
        raise Refused(str(exc))


def write_all(result: DepthResult, folder: Path, stem: str, formats, cmap: str = "", near_white: bool = True, settings=None, plain=(), keep_raw: bool = True, cut=None) -> dict:
    import numpy as np

    from app.depth import adjust

    unit, stats = normalise.unit(result, near_white)
    chosen = settings or adjust.Settings()
    raw_values = result.values
    if cut is not None:
        from app.masks import apply as masking

        if cut.fit:
            unit = masking.fit_unit(unit, cut)
        raw_values = masking.apply_raw(result.values, cut)
    shaped = adjust.apply(unit, chosen)
    files = {}
    for fmt in formats:
        name = "%s_%s%s" % (stem, LABELS.get(fmt) or "depth_" + (cmap or "Spectral_r"), writers.SUFFIX[fmt])
        plane = unit if fmt in plain else shaped
        if cut is not None and fmt != "colour":
            plane = masking.apply_unit(plane, cut)
        files[fmt] = str(writers.write(fmt, Path(folder) / name, plane, raw_values, cmap, cut.weight if cut is not None else None))
    if cut is not None:
        files["alpha"] = str(writers.alpha_png(Path(folder) / ("%s_alpha.png" % stem), cut.weight))
    raw = Path(folder) / "raw.npy"
    if keep_raw:
        temp = raw.with_name("raw.part.npy")
        np.save(temp, result.values.astype(np.float32))
        temp.replace(raw)
    normals = None
    if keep_raw and result.normals is not None:
        normals = Path(folder) / "normals.npy"
        temp = normals.with_name("normals.part.npy")
        np.save(temp, np.asarray(result.normals, dtype=np.float16))
        temp.replace(normals)
    return {
        "files": files,
        "kind": result.kind,
        "unit": "metres" if result.kind == METRES else "relative",
        "low": round(stats["low"], 6),
        "high": round(stats["high"], 6),
        "filled": stats["filled"],
        "seconds": round(result.seconds, 3),
        "inputSize": result.input_size,
        "size": list(result.size),
        "raw": str(raw),
        **({"normals": str(normals)} if normals is not None else {}),
        "settings": chosen.entry(),
        "extra": result.extra,
    }
