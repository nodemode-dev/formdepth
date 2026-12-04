from app.cmd.adjust_params import PARAMS as ADJUST
from app.cmd.registry import CommandError, Param, command


@command(
    "bridge.send_blender",
    "Send to Blender",
    "Get a picture's depth result ready for Blender, where the FormDepth Link add-on brings it in: a plane the picture's shape displaced by the depth map, a textured relief mesh, or a point cloud, each with a camera matched to the picture's field of view. The files go into FormDepth's hand-off folder and become the latest send, which the add-on's Import Latest and Live read.",
    params=(
        Param("item", "string", "The item's id from project.list.", True, 20),
        Param("result", "string", "The picture result's id (model@size).", True, 80),
        Param("what", "string", "plane, mesh or points. Default plane.", False, 10),
        Param("scale", "number", "Relief height for the nearest point, 0 to 2 picture heights. Default 0.3.", False),
        Param("metric", "boolean", "For mesh and points from a metric model, place them in metres in front of the camera. Default true.", False),
        Param("decimate", "integer", "For a mesh, about this many triangles at most (0 keeps all). Default 400000.", False),
        Param("mask", "string", "For mesh and points, keep only a mask's part: its id from project.list.", False, 20),
        Param("mask_mode", "string", "subject or background. Default subject.", False, 12),
        *ADJUST,
    ),
    asks=True,
)
def send_blender(doc, item: str, result: str, what: str = "plane", scale: float = 0.3, metric: bool = True, decimate: int = 400_000, mask: str = "", mask_mode: str = "subject", **settings) -> dict:
    from app.bridges import blender
    from app.project.store import ProjectError

    if not 0 <= scale <= 2:
        raise CommandError("scale is 0 to 2.")
    if what == "plane" and mask.strip():
        raise CommandError("A plane is the whole picture; send a mesh or points to keep only a mask's part.")
    try:
        return blender.send(item, result, what, scale, metric, decimate, settings, mask.strip(), mask_mode.strip() or "subject")
    except (ValueError, ProjectError, OSError) as exc:
        raise CommandError(str(exc))


@command(
    "bridge.blender_latest",
    "Latest Send to Blender",
    "What was last sent to Blender, as the FormDepth Link add-on reads it: the item and result, plane, mesh or points, the files, the camera and a stamp that changes with every send.",
    read_only=True,
)
def blender_latest(doc) -> dict:
    from app.bridges import blender

    found = blender.latest()
    return {"latest": found, "folder": str(blender.folder())}
