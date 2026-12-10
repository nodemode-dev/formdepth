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
        Param("decimate", "integer", "Bring a mesh down to about this many triangles (at least 100); 0 keeps every triangle. Default 0.", False),
        Param("normals", "string", "auto, model, depth or none: the model's own normals (MoGe-2), ones worked out from the depth, or none. Default auto.", False, 10),
        Param("texture", "boolean", "Put the picture on a GLB mesh as a texture (colour picture or map). Default true.", False),
        Param("camera", "boolean", "Write the picture's camera into the file: a glTF camera, or intrinsics in PLY and OBJ comments. Default true.", False),
        *ADJUST,
        *MASK,
    ),
)
def export_geometry(doc, item: str, result: str, folder: str, kind: str = "mesh", format: str = "glb", step: int = 2, scale: float = 0.3, edge: float = 0.08, colour: str = "picture", colour_map: str = "", metric: bool = False,
                    decimate: int = 0, normals: str = "auto", texture: bool = True, camera: bool = True, mask: str = "", mask_mode: str = "subject", fit: bool = False, **settings) -> dict:
    from pathlib import Path

    from app.geometry import build, writers
    from app.project.store import ProjectError

    target = Path(folder.strip()).expanduser()
    if not folder.strip() or not target.is_absolute():
        raise CommandError("The folder to export into must be a full path, such as one the folder picker gives.")
    options = build.Options(kind, step, scale, edge, colour, colour_map, metric, decimate, normals, texture, camera, mask, mask_mode, fit, settings)
    try:
        made = build.make(item, result, options)
        path = writers.write(format, target /("%s.%s" % (made.name, format)), made.shape, made.texture if format == "glb" else None, made.cam if camera else None, made.extras)
    except (ValueError, ProjectError, OSError) as exc:
        raise CommandError(str(exc))
    except ImportError:
        from app.depth import runtime

        raise CommandError(runtime.missing("onnx"))
    shape = made.shape
    return {"file": str(path), "vertices": shape.vertices, "triangles": int(len(shape.faces)), "metric": made.extras["units"] == "m", "camera": made.cam, "normals": shape.normals is not None, "textured": made.texture is not None and format == "glb"}
