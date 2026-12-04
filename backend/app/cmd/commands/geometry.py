from app.cmd.adjust_params import PARAMS as ADJUST
from app.cmd.mask_params import PARAMS as MASK
from app.cmd.registry import CommandError, Param, command


@command(
    "geometry.export",
    "Export Geometry",
    "Turn a picture's depth map into 3D and write it: a relief mesh or a point cloud, as PLY, OBJ or GLB, coloured by the picture, by the depth or through a colour map. A relief stands on the picture plane, 1 unit high by the picture's aspect wide; with metric on and a metric model, points are placed in metres in front of the camera.",
    params=(
        Param("item", "string", "The item's id from project.list.", True, 20),
        Param("result", "string", "The result's id (model@size).", True, 80),
        Param("folder", "string", "The folder to write into, made when missing; ~ is the home folder.", True, 1024),
        Param("kind", "string", "mesh or points. Default mesh.", False, 10),
        Param("format", "string", "ply, obj or glb. Default glb.", False, 10),
        Param("step", "integer", "Take every n-th pixel, 1 to 16. Default 2.", False),
        Param("scale", "number", "Relief height for the nearest point, 0 to 2 picture heights. Default 0.3.", False),
        Param("edge", "number", "Leave out triangles whose corners differ by more than this in depth (0..1, or a share of the median distance with metric). 0 keeps all. Default 0.08.", False),
        Param("colour", "string", "picture, depth or map. Default picture.", False, 10),
        Param("colour_map", "string", "The colour map when colour is map.", False, 40),
        Param("metric", "boolean", "Place points in metres when the result is metric. Default false.", False),
        *ADJUST,
        *MASK,
    ),
)
def export_geometry(doc, item: str, result: str, folder: str, kind: str = "mesh", format: str = "glb", step: int = 2, scale: float = 0.3, edge: float = 0.08, colour: str = "picture", colour_map: str = "", metric: bool = False,
                    mask: str = "", mask_mode: str = "subject", fit: bool = False, **settings) -> dict:
    from pathlib import Path

    from app.depth import adjust, colour as maps, develop, images, normalise
    from app.geometry import relief, writers
    from app.project.store import ProjectError, project

    if kind not in ("mesh", "points"):
        raise CommandError("kind is mesh or points, not %s." % kind)
    if colour not in ("picture", "depth", "map"):
        raise CommandError("colour is picture, depth or map, not %s." % colour)
    if not 1 <= step <= 16 or not 0 <= scale <= 2 or not 0 <= edge <= 1:
        raise CommandError("step is 1 to 16, scale 0 to 2 and edge 0 to 1.")
    try:
        store = project()
        entry = store.item(item)
        found = next((r for r in store.snapshot()["results"].get(item, []) if r["id"] == result and not r.get("video")), None)
        if found is None:
            raise ProjectError("Item %s has no picture result %s." % (item, result))
        if not found.get("raw"):
            raise ProjectError("%s was made before raw values were kept; make it again." % result)
        depth = develop.load(found)
        unit, _ = normalise.unit(depth, bool(found.get("nearWhite", True)))
        from app.masks import apply as masking

        cut = masking.cut_for(item, mask.strip(), mask_mode.strip() or "subject", fit, depth.size)
        if cut is not None and cut.fit:
            unit = masking.fit_unit(unit, cut)
        shaped = adjust.apply(unit, adjust.Settings.of(settings))
        picture = images.read(store.source(item))
        rgb = picture.rgb if colour == "picture" else maps.apply(shaped, colour_map or "Spectral_r") if colour == "map" else None
        metres = depth.values if metric and found.get("unit") == "metres" else None
        if metric and metres is None:
            raise ProjectError("%s is not metric; use a metric model or leave metric off." % result)
        shape = relief.build(shaped, rgb, step, scale, edge, kind == "mesh", metres, picture.focal_px, cut.weight if cut is not None else None)
        tail = "" if cut is None else "_%s-%s" % (mask.strip(), cut.mode)
        name = "%s_%s_%s%s.%s" % (Path(entry["name"]).stem or item, result.replace("@", "-"), "relief" if kind == "mesh" else "points", tail, format)
        path = writers.write(format, Path(folder).expanduser() / name, shape)
    except (ValueError, ProjectError, OSError) as exc:
        raise CommandError(str(exc))
    except ImportError:
        from app.depth import runtime

        raise CommandError(runtime.missing("onnx"))
    return {"file": str(path), "vertices": shape.vertices, "triangles": int(len(shape.faces)), "metric": metres is not None}
