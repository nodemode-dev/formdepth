import base64
from pathlib import Path

KINDS = ("picture", "depth", "colour", "normals", "mask", "overlay")
LONG_SIDE = 768
MAX_SIDE = 1536


class ViewError(LookupError):
    pass


def _inside(item: str, path: Path) -> Path:
    from app.project.store import project

    if project().item_dir(item) not in path.parents or not path.is_file():
        raise ViewError("That file is not in the project.")
    return path


def _picture(item: str, frame: int | None):
    import cv2

    from app.project.store import project
    from app.video import frames

    entry = project().item(item)
    if entry.get("kind") == "video":
        last = int(entry.get("frames") or 0) - 1
        index = 0 if frame is None else frame
        if not 0 <= index <= last:
            raise ViewError("%s has frames 0 to %d." % (entry["name"], last))
        path = _inside(item, Path(frames.frame_path(project().item_dir(item), index)))
    else:
        path = project().source(item)
    image = cv2.imread(str(path), cv2.IMREAD_COLOR)
    if image is None:
        raise ViewError("The picture could not be read.")
    return image


def _result(item: str, result: str) -> dict:
    from app.project.store import project

    found = next((r for r in project().snapshot()["results"].get(item, []) if r["id"] == result), None)
    if found is None:
        raise ViewError("Item %s has no result %s. formdepth_project_list gives each item's results." % (item, result))
    return found


def _depth(item: str, result: str, frame: int | None):
    import cv2

    found = _result(item, result)
    if found.get("video"):
        index = found["first"] if frame is None else frame
        if not found["first"] <= index <= found["last"]:
            raise ViewError("%s has depth for frames %d to %d." % (result, found["first"], found["last"]))
        path = Path(found["preview"] % (index + 1))
    else:
        path = Path(found["preview"])
    image = cv2.imread(str(_inside(item, path)), cv2.IMREAD_COLOR)
    if image is None:
        raise ViewError("The depth preview could not be read.")
    return image


def _mask_alpha(item: str, mask: str):
    import cv2

    from app.project.store import project

    record = project().mask(item, mask)
    alpha = cv2.imread(str(_inside(item, Path(record["files"]["alpha"]))), cv2.IMREAD_GRAYSCALE)
    if alpha is None:
        raise ViewError("The mask could not be read.")
    return alpha


def render(item: str, kind: str, result: str = "", mask: str = "", frame: int | None = None, side: int = LONG_SIDE) -> tuple[bytes, str, dict]:
    import cv2
    import numpy as np

    from app.depth import colour as maps

    if kind not in KINDS:
        raise ViewError("kind is %s, not %s." % (", ".join(KINDS), kind))
    if kind in ("depth", "colour", "normals") and not result:
        raise ViewError("Name the result to view: result is its id (model@size).")
    if kind in ("mask", "overlay") and not mask:
        raise ViewError("Name the mask to view: mask is its id from formdepth_project_list.")
    if kind == "picture":
        image = _picture(item, frame)
    elif kind == "depth":
        image = _depth(item, result, frame)
    elif kind == "colour":
        grey = cv2.cvtColor(_depth(item, result, frame), cv2.COLOR_BGR2GRAY).astype(np.float32) / 255.0
        image = cv2.cvtColor(maps.apply(grey, "Spectral_r"), cv2.COLOR_RGB2BGR)
    elif kind == "normals":
        made = (_result(item, result).get("normalMap") or {}).get("file")
        if not made:
            raise ViewError("%s has no normal map yet; make one with formdepth_depth_normals." % result)
        image = cv2.imread(str(_inside(item, Path(made))), cv2.IMREAD_UNCHANGED)
        if image is not None and image.dtype == np.uint16:
            image = np.round(image / 257.0).astype(np.uint8)
    elif kind == "mask":
        image = cv2.cvtColor(_mask_alpha(item, mask), cv2.COLOR_GRAY2BGR)
    else:
        picture = _picture(item, frame)
        alpha = _mask_alpha(item, mask).astype(np.float32) / 255.0
        if alpha.shape[:2] != picture.shape[:2]:
            alpha = cv2.resize(alpha, (picture.shape[1], picture.shape[0]), interpolation=cv2.INTER_LINEAR)
        tint = np.zeros_like(picture)
        tint[:] = (80, 60, 255)
        weight = (alpha * 0.45)[..., None]
        image = np.round(picture * (1 - weight) + tint * weight).astype(np.uint8)
    if image is None:
        raise ViewError("The image could not be read.")
    height, width = image.shape[:2]
    side = max(64, min(int(side or LONG_SIDE), MAX_SIDE))
    shrink = min(1.0, side / float(max(width, height)))
    if shrink < 1.0:
        image = cv2.resize(image, (max(1, round(width * shrink)), max(1, round(height * shrink))), interpolation=cv2.INTER_AREA)
    ok, data = cv2.imencode(".png" if kind in ("depth", "mask", "normals") else ".jpg", image, [] if kind in ("depth", "mask", "normals") else [cv2.IMWRITE_JPEG_QUALITY, 88])
    if not ok:
        raise ViewError("The image could not be encoded.")
    mime = "image/png" if kind in ("depth", "mask", "normals") else "image/jpeg"
    about = {"item": item, "kind": kind, "width": image.shape[1], "height": image.shape[0], "sourceWidth": width, "sourceHeight": height}
    if result:
        about["result"] = result
    if mask:
        about["mask"] = mask
    if frame is not None:
        about["frame"] = frame
    return data.tobytes(), mime, about


def content(data: bytes, mime: str, about: dict) -> dict:
    import json

    return {
        "content": [{"type": "image", "data": base64.b64encode(data).decode("ascii"), "mimeType": mime}, {"type": "text", "text": json.dumps(about)}],
        "structuredContent": about,
    }
