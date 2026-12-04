from app.cmd.registry import CommandError, Param, command

SOURCES = ("auto", "model", "depth")


def _found(item: str, result: str) -> tuple[dict, dict]:
    from pathlib import Path

    from app.project.store import ProjectError, project

    try:
        store = project()
        entry = store.item(item)
    except ProjectError as exc:
        raise CommandError(str(exc))
    found = next((r for r in store.snapshot()["results"].get(item, []) if r["id"] == result and not r.get("video")), None)
    if found is None:
        raise CommandError("Item %s has no picture result %s. project.list gives each item's results." % (item, result))
    if not found.get("raw") or not Path(found["raw"]).is_file():
        raise CommandError("%s was made before raw values were kept; make it again with depth.run." % result)
    return entry, found


def camera_of(item: str, found: dict, width: int, height: int) -> dict:
    from app.depth import images
    from app.geometry import camera
    from app.project.store import project

    focal = None
    if not (found.get("extra") or {}).get("camera"):
        try:
            focal = images.read(project().source(item)).focal_px
        except (ValueError, OSError):
            focal = None
    return camera.of_result(found, width, height, focal)


@command(
    "depth.camera",
    "Picture Camera",
    "The camera a picture's depth result was seen from: the focal length in pixels and on a 36 mm film, both fields of view, the intrinsics as shares of the picture, and where it came from (moge when MoGe-2 estimated it, exif from the picture's focal length, guess for a 26 mm lens).",
    params=(
        Param("item", "string", "The item's id from project.list.", True, 20),
        Param("result", "string", "The result's id (model@size).", True, 80),
    ),
    read_only=True,
)
def depth_camera(doc, item: str, result: str) -> dict:
    from app.depth import develop
    from app.geometry import camera

    _, found = _found(item, result)
    width, height = develop.load(found).size
    cam = camera_of(item, found, width, height)
    return {"camera": cam, "matrix": camera.matrix(cam), "lensMm": camera.lens_mm(cam), "metric": found.get("unit") == "metres"}


@command(
    "depth.normals",
    "Make a Normal Map",
    "Write a normal map for a picture's depth result into the project, beside its developed files: from the model's own normals when it gives them (MoGe-2), otherwise worked out from the depth map through its camera. OpenGL colours by default (Blender, glTF), or DirectX.",
    params=(
        Param("item", "string", "The item's id from project.list.", True, 20),
        Param("result", "string", "The result's id (model@size).", True, 80),
        Param("source", "string", "auto, model or depth. auto uses the model's normals when it has them. Default auto.", False, 10),
        Param("style", "string", "opengl or directx. Default opengl.", False, 10),
        Param("bits", "integer", "8 or 16. Default 16.", False),
    ),
)
def depth_normals(doc, item: str, result: str, source: str = "auto", style: str = "opengl", bits: int = 16) -> dict:
    import time
    from pathlib import Path

    from app.depth import develop, normalise, writers
    from app.geometry import normals
    from app.project.store import project

    if source not in SOURCES:
        raise CommandError("source is auto, model or depth, not %s." % source)
    if style not in normals.STYLES or bits not in (8, 16):
        raise CommandError("style is opengl or directx, and bits 8 or 16.")
    entry, found = _found(item, result)
    depth = develop.load(found)
    if source == "model" and depth.normals is None:
        raise CommandError("%s gives no normals of its own; use source depth, or a MoGe-2 result." % result)
    width, height = depth.size
    cam = camera_of(item, found, width, height)
    used = "model" if depth.normals is not None and source != "depth" else "depth"
    try:
        if used == "model":
            made = depth.normals
        else:
            metric = found.get("unit") == "metres"
            unit = None if metric else normalise.unit(depth, True)[0]
            made = normals.from_depth(depth.values, cam, metric, unit)
        stem = Path(entry["name"]).stem or item
        target = Path(found["raw"]).parent / develop.FOLDER / ("%s_normal_%s.png" % (stem, style))
        path = writers.normal_png(target, normals.encode(made, style), bits)
    except (ValueError, OSError) as exc:
        raise CommandError(str(exc))
    record = {"file": str(path), "style": style, "bits": bits, "source": used, "at": time.strftime("%Y-%m-%dT%H:%M:%S%z")}
    updated = dict(found)
    updated["normalMap"] = record
    project().add_result(item, updated)
    return {"item": item, "result": result, "normalMap": record, "camera": cam}
