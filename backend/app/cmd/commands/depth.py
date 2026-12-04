from app.cmd.registry import CommandError, Param, command
from app.depth import runtime


@command(
    "depth.runtime",
    "Show Model Runtime",
    "Say which model runtimes the engine has: ONNX Runtime and its providers, PyTorch and its device (cuda, mps or cpu), and the imaging packages. Models whose runtime is missing are refused with runtime_missing.",
    params=(Param("fresh", "boolean", "Look again instead of using what was found at the first ask.", False),),
    read_only=True,
)
def show_runtime(doc, fresh: bool = False) -> dict:
    return runtime.report(fresh)


def _words(text: str) -> list[str]:
    return [w.strip() for w in text.split(",") if w.strip()]


@command(
    "depth.run",
    "Make Depth Maps",
    "Make depth maps for pictures in the project with one model. Runs in the background and answers with a job id; depth events report each picture. Each picture gets an 8-bit preview plus the formats asked for, beside it in the project.",
    params=(
        Param("model", "string", "The model's id from model.list (for example da3-small). It must be installed, and a your-choice model accepted by the person.", True, 60),
        Param("items", "string", "Item ids from project.list, separated by commas, or all.", False, 4000),
        Param("input_size", "integer", "The size the network sees, 140 to 2016, snapped to a multiple of 14. Larger is finer and slower. Empty means the model's own (518 or 504).", False),
        Param("formats", "string", "Files to write, separated by commas: png16 (0 to 65535), png8, tiff32 (float 0 to 1), exr (the model's raw values, metres for metric models), colour. Default png16,tiff32.", False, 80),
        Param("colour_map", "string", "The colour map for the colour format, from depth.colour_maps. Default Spectral_r.", False, 40),
        Param("near_white", "boolean", "Near is white (the default) or, when false, far is white.", False),
        Param("temporal", "number", "Videos only: how much each frame leans on the one before, 0 (none) to 0.95, after matching their scale. Default 0.3, which steadies flicker without smearing motion.", False),
        Param("first", "integer", "Videos only: the first frame to run, from 0. Default 0.", False),
        Param("last", "integer", "Videos only: the last frame to run; -1 or empty for the end.", False),
    ),
)
def run(doc, model: str, items: str = "all", input_size: int = 0, formats: str = "", colour_map: str = "", near_white: bool = True, temporal: float = 0.3, first: int = 0, last: int = -1) -> dict:
    from app.depth import jobs, service
    from app.project.store import project

    known = [i["id"] for i in project().snapshot()["items"]]
    chosen = known if items.strip().lower() in ("", "all") else _words(items)
    if not chosen:
        raise CommandError("The project has no pictures. Add one with project.add, or drop one on the window.")
    try:
        return jobs.submit(chosen, model, input_size or None, _words(formats) or list(jobs.DEFAULT_FORMATS), colour_map.strip(), near_white, float(temporal), first, last)
    except service.Refused as exc:
        raise CommandError(str(exc))


@command(
    "depth.develop",
    "Develop Depth Map",
    "Write a made depth map again with adjustments, without running the model: smoothing that keeps edges, near and far clip, gamma, contrast, brightness, levels and invert, in that order, then the formats asked for and, on request, every colour map. Files go to the result's developed folder.",
    params=(
        Param("item", "string", "The item's id from project.list.", True, 20),
        Param("result", "string", "The result's id from project.list (model@size).", True, 80),
        Param("smooth", "number", "Smoothing radius in pixels that keeps edges, 0 to 24. Default 0.", False),
        Param("near", "number", "The part of the 0..1 map that becomes black after clipping, 0 to 0.99. Default 0.", False),
        Param("far", "number", "The part that becomes white, 0.01 to 1, at least 0.01 above near. Default 1.", False),
        Param("gamma", "number", "0.2 to 5; above 1 lifts the middle. Default 1.", False),
        Param("contrast", "number", "-99 to 99. Default 0.", False),
        Param("brightness", "number", "-100 to 100. Default 0.", False),
        Param("levels", "number", "0 for smooth, or 2 to 256 steps. Default 0.", False),
        Param("invert", "boolean", "Swap near and far after the other steps. Default false.", False),
        Param("formats", "string", "Files to write, separated by commas: png16, png8, tiff32, exr, colour. Default png16,tiff32.", False, 80),
        Param("colour_map", "string", "The colour map for the colour format, from depth.colour_maps. Default Spectral_r.", False, 40),
        Param("maps", "string", "Also write the map through every colour map of a group: default (nineteen) or full (each map once). Empty for none.", False, 10),
    ),
)
def develop(doc, item: str, result: str, smooth: float = 0.0, near: float = 0.0, far: float = 1.0, gamma: float = 1.0, contrast: float = 0.0, brightness: float = 0.0, levels: float = 0.0, invert: bool = False, formats: str = "", colour_map: str = "", maps: str = "") -> dict:
    from app.depth import adjust, develop as developing, jobs
    from app.depth.normalise import FlatMap
    from app.project.store import ProjectError

    if maps not in ("", "default", "full"):
        raise CommandError("maps is default, full or empty, not %s." % maps)
    try:
        chosen = adjust.Settings.of({"smooth": smooth, "near": near, "far": far, "gamma": gamma, "contrast": contrast, "brightness": brightness, "levels": levels, "invert": invert})
        return developing.render(item, result, chosen, _words(formats) or list(jobs.DEFAULT_FORMATS), colour_map.strip(), maps)
    except (ValueError, ProjectError, FlatMap) as exc:
        raise CommandError(str(exc))
    except ImportError:
        raise CommandError(runtime.missing("onnx"))


@command("depth.stop", "Stop Depth Maps", "Drop queued depth jobs and end the running one after the picture it is on.")
def stop(doc) -> dict:
    from app.depth import jobs

    return jobs.stop()


@command("depth.status", "Depth Job Status", "Say which depth job runs, how far it is, how many wait, and how the last twenty went.", read_only=True)
def status(doc) -> dict:
    from app.depth import jobs

    return jobs.status()


@command("depth.colour_maps", "List Colour Maps", "List the colour map names the colour format and the window's viewer take, each with 16 hex stops.", read_only=True)
def colour_maps(doc) -> dict:
    from app.depth import colour

    try:
        return {"maps": colour.swatches()}
    except ImportError:
        raise CommandError(runtime.missing("onnx"))
