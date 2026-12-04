from dataclasses import dataclass, field
from pathlib import Path

KINDS = ("mesh", "points")
COLOURS = ("picture", "depth", "map")
NORMALS = ("auto", "model", "depth", "none")
JPEG_QUALITY = 92


@dataclass
class Options:
    kind: str = "mesh"
    step: int = 2
    scale: float = 0.3
    edge: float = 0.08
    colour: str = "picture"
    colour_map: str = ""
    metric: bool = False
    decimate: int = 0
    normals: str = "auto"
    texture: bool = True
    camera: bool = True
    mask: str = ""
    mask_mode: str = "subject"
    fit: bool = False
    settings: dict = field(default_factory=dict)

    def check(self) -> None:
        if self.kind not in KINDS:
            raise ValueError("kind is mesh or points, not %s." % self.kind)
        if self.colour not in COLOURS:
            raise ValueError("colour is picture, depth or map, not %s." % self.colour)
        if self.normals not in NORMALS:
            raise ValueError("normals is auto, model, depth or none, not %s." % self.normals)
        if not 1 <= self.step <= 16 or not 0 <= self.scale <= 2 or not 0 <= self.edge <= 1:
            raise ValueError("step is 1 to 16, scale 0 to 2 and edge 0 to 1.")
        if self.decimate and self.kind != "mesh":
            raise ValueError("Only a mesh can be decimated; leave decimate at 0 for points.")


@dataclass
class Made:
    shape: object
    cam: dict
    texture: bytes | None
    extras: dict
    name: str


def picture_result(item: str, result: str) -> tuple[dict, dict]:
    from app.project.store import ProjectError, project

    store = project()
    entry = store.item(item)
    found = next((r for r in store.snapshot()["results"].get(item, []) if r["id"] == result and not r.get("video")), None)
    if found is None:
        raise ProjectError("Item %s has no picture result %s." % (item, result))
    if not found.get("raw"):
        raise ProjectError("%s was made before raw values were kept; make it again." % result)
    return entry, found


def make(item: str, result: str, options: Options) -> Made:
    import cv2

    from app.depth import adjust, colour as maps, develop, images, normalise
    from app.geometry import camera, decimate, normals, relief
    from app.masks import apply as masking
    from app.project.store import ProjectError, project

    options.check()
    entry, found = picture_result(item, result)
    depth = develop.load(found)
    unit, _ = normalise.unit(depth, bool(found.get("nearWhite", True)))
    cut = masking.cut_for(item, options.mask.strip(), options.mask_mode.strip() or "subject", options.fit, depth.size)
    if cut is not None and cut.fit:
        unit = masking.fit_unit(unit, cut)
    shaped = adjust.apply(unit, adjust.Settings.of(options.settings))
    picture = images.read(project().source(item))
    width, height = depth.size
    cam = camera.of_result(found, width, height, picture.focal_px)
    is_metric = found.get("unit") == "metres"
    metres = depth.values if options.metric and is_metric else None
    if options.metric and metres is None:
        raise ProjectError("%s is not metric; use a metric model or leave metric off." % result)
    if options.normals == "model" and depth.normals is None:
        raise ProjectError("%s gives no normals of its own; use normals depth or auto." % result)
    normal_map = None
    if options.normals != "none":
        if depth.normals is not None and options.normals != "depth":
            normal_map = depth.normals
        elif metres is not None:
            normal_map = normals.from_depth(metres, cam, True)
        else:
            normal_map = normals.from_depth(None, cam, False, normalise.unit(depth, True)[0], options.scale)
    rgb = picture.rgb if options.colour == "picture" else maps.apply(shaped, options.colour_map or "Spectral_r") if options.colour == "map" else None
    shape = relief.build(shaped, rgb, options.step, options.scale, options.edge, options.kind == "mesh", metres, picture.focal_px, cut.weight if cut is not None else None, cam if metres is not None else None, normal_map)
    if options.decimate:
        shape = decimate.decimate(shape, options.decimate)
    texture = None
    if options.texture and options.kind == "mesh" and rgb is not None:
        ok, data = cv2.imencode(".jpg", cv2.cvtColor(rgb, cv2.COLOR_RGB2BGR), [cv2.IMWRITE_JPEG_QUALITY, JPEG_QUALITY])
        texture = data.tobytes() if ok else None
    extras = {"item": item, "result": result, "units": "m" if metres is not None else "relief", "camera": cam, "matrix": camera.matrix(cam), "lensMm": camera.lens_mm(cam)}
    tail = "" if cut is None else "_%s-%s" % (options.mask.strip(), cut.mode)
    name = "%s_%s_%s%s" % (Path(entry["name"]).stem or item, result.replace("@", "-"), "relief" if options.kind == "mesh" else "points", tail)
    return Made(shape, cam, texture, extras, name)
