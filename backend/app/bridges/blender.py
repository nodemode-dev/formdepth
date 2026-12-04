import json
import os
import shutil
import time
from pathlib import Path

WHAT = ("plane", "mesh", "points")
LATEST = "latest.json"
FOLDER = "blender"
PLANE_SIDE = 2048
MESH_TRIANGLES = 400_000


def folder() -> Path:
    from app.core import config

    return config.data_dir() / "handoff" / FOLDER


def _key(item: str, result: str) -> str:
    return "%s_%s" % (item, "".join(c if c.isalnum() else "-" for c in result))


def _write_json(target: Path, record: dict) -> None:
    temp = target.with_name(target.name + ".part")
    temp.write_text(json.dumps(record, indent=2) + "\n", encoding="utf-8")
    os.replace(temp, target)


def _plane_maps(made_unit, rgb, target: Path) -> dict:
    import cv2
    import numpy as np

    height, width = made_unit.shape
    shrink = min(1.0, PLANE_SIDE / float(max(width, height)))
    size = (max(1, int(round(width * shrink))), max(1, int(round(height * shrink))))
    height_map = cv2.resize(made_unit, size, interpolation=cv2.INTER_AREA) if shrink < 1 else made_unit
    picture = cv2.resize(rgb, size, interpolation=cv2.INTER_AREA) if shrink < 1 else rgb
    displace = target / "displace.png"
    colour = target / "picture.png"
    cv2.imwrite(str(displace), np.round(np.clip(height_map, 0, 1) * 65535.0).astype(np.uint16))
    cv2.imwrite(str(colour), cv2.cvtColor(picture, cv2.COLOR_RGB2BGR))
    return {"displace": str(displace), "picture": str(colour), "mapSize": list(size)}


def send(item: str, result: str, what: str = "plane", scale: float = 0.3, metric: bool = True, decimate: int = MESH_TRIANGLES, settings: dict | None = None, mask: str = "", mask_mode: str = "subject") -> dict:
    from app.depth import adjust, develop, images, normalise
    from app.geometry import build, camera, writers
    from app.project.store import project

    if what not in WHAT:
        raise ValueError("Blender takes a plane, mesh or points, not %s." % what)
    entry, found = build.picture_result(item, result)
    key = "%s_%s" % (_key(item, result), what)
    target = folder() / key
    temp = folder() / (key + ".part")
    shutil.rmtree(temp, ignore_errors=True)
    temp.mkdir(parents=True, exist_ok=True)
    is_metric = found.get("unit") == "metres"
    record = {"item": item, "result": result, "name": Path(entry["name"]).stem or item, "what": what, "key": key, "scale": scale}
    if what == "plane":
        depth = develop.load(found)
        unit, _ = normalise.unit(depth, True)
        shaped = adjust.apply(unit, adjust.Settings.of(settings or {}))
        picture = images.read(project().source(item))
        width, height = depth.size
        cam = camera.of_result(found, width, height, picture.focal_px)
        files = _plane_maps(shaped, picture.rgb, temp)
        record.update({"units": "relief", "camera": cam, "aspect": width / height, "size": [width, height]})
        if is_metric:
            record["metres"] = {"near": float(depth.values.min()), "far": float(depth.values.max())}
    else:
        options = build.Options(kind="mesh" if what == "mesh" else "points", metric=metric and is_metric, decimate=decimate if what == "mesh" else 0, scale=scale, mask=mask, mask_mode=mask_mode, settings=settings or {})
        made = build.make(item, result, options)
        fmt = "glb"
        path = writers.write(fmt, temp / ("%s.%s" % (what, fmt)), made.shape, made.texture, made.cam, made.extras)
        files = {what: str(target / path.name)}
        record.update({"units": made.extras["units"], "camera": made.cam, "aspect": made.cam["width"] / made.cam["height"], "size": [made.cam["width"], made.cam["height"]], "vertices": made.shape.vertices, "triangles": int(len(made.shape.faces))})
    if what == "plane":
        files = {k: (str(target / Path(v).name) if isinstance(v, str) else v) for k, v in files.items()}
    record["lensMm"] = camera.lens_mm(record["camera"])
    record["files"] = files
    record["sent"] = time.time()
    record["stamp"] = "%s-%d" % (key, int(record["sent"] * 1000))
    shutil.rmtree(target, ignore_errors=True)
    os.replace(temp, target)
    _write_json(target / "scene.json", record)
    _write_json(folder() / LATEST, record)
    return record


def latest() -> dict | None:
    try:
        record = json.loads((folder() / LATEST).read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return None
    return record if isinstance(record, dict) else None
