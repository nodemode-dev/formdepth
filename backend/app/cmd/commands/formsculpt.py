from app.cmd.adjust_params import PARAMS as ADJUST
from app.cmd.mask_params import PARAMS as MASK
from app.cmd.registry import CommandError, Param, command


@command(
    "bridge.formsculpt_status",
    "FormSculpt GoF Status",
    "Where FormSculpt's GoF folder is (the shared hand-off folder its Blender, Unreal and FormSurface receivers watch), how it was found, whether FormSculpt is running, and what FormDepth has sent there.",
    read_only=True,
)
def formsculpt_status(doc) -> dict:
    from app.bridges import formsculpt

    return formsculpt.status()


@command(
    "bridge.send_formsculpt",
    "Send to FormSculpt",
    "Write a picture's depth result as a mesh into FormSculpt's GoF folder and list it in gof.json, so FormSculpt's receivers pick it up: Blender's FormSculpt add-on and Unreal for target blender or unreal, FormSurface for formsurface (handed over at once when FormSculpt and FormSurface run), any app as OBJ for any. A textured relief mesh with normals and the camera, in metres for a metric result.",
    params=(
        Param("item", "string", "The item's id from project.list.", True, 20),
        Param("result", "string", "The picture result's id (model@size).", True, 80),
        Param("target", "string", "blender, unreal, formsurface or any. Default blender.", False, 12),
        Param("decimate", "integer", "About this many triangles at most (0 keeps all). Default 200000.", False),
        Param("metric", "boolean", "Place a metric model's mesh in metres. Default true.", False),
        Param("step", "integer", "Take every n-th pixel, 1 to 16. Default 2.", False),
        Param("scale", "number", "Relief height for the nearest point, 0 to 2 picture heights. Default 0.3.", False),
        Param("folder", "string", "The GoF folder; empty finds it (FORMSCULPT_GOF, then the running FormSculpt, then Formsculpt/GoF in the home folder).", False, 1024),
        *ADJUST,
        *MASK,
    ),
    asks=True,
)
def send_formsculpt(doc, item: str, result: str, target: str = "blender", decimate: int = 200_000, metric: bool = True, step: int = 2, scale: float = 0.3, folder: str = "", mask: str = "", mask_mode: str = "subject", fit: bool = False, **settings) -> dict:
    from app.bridges import formsculpt
    from app.geometry import build, writers
    from app.project.store import ProjectError

    if target not in formsculpt.TARGETS:
        raise CommandError("target is %s, not %s. Unity reads FBX, which FormDepth does not write; send Unity an OBJ with target any." % (", ".join(formsculpt.TARGETS), target))
    fmt = formsculpt.TARGETS[target]
    try:
        _, found = build.picture_result(item, result)
        options = build.Options(kind="mesh", step=step, scale=scale, metric=metric and found.get("unit") == "metres", decimate=decimate, mask=mask, mask_mode=mask_mode, fit=fit, settings=settings)
        made = build.make(item, result, options)
        where, source = formsculpt.folder(folder)
        where.mkdir(parents=True, exist_ok=True)
        file = "formdepth_%s.%s" % (formsculpt._stem(made.name), fmt)
        path = writers.write(fmt, where / file, made.shape, made.texture if fmt == "glb" else None, made.cam, made.extras)
        entry = formsculpt.entry_for(made.name, file, fmt, target, item, result, made.shape, made.extras["units"])
        manifest = formsculpt.record(where, entry)
    except (ValueError, ProjectError, OSError) as exc:
        raise CommandError(str(exc))
    answer = {"folder": str(where), "found": source, "path": str(path), "manifest": str(manifest), "entry": entry}
    if target == "formsurface":
        answer["formsurface"] = formsculpt.hand_to_formsurface(file)
    return answer
