from app.cmd.registry import CommandError, Param, command

ITEM = Param("item", "string", "The item's id from project.list.", True, 20)
POINTS = Param("points", "array", "Clicks in the picture's own pixels: [x, y] keeps what is under it, [x, y, false] leaves it out. Up to 32.", False)
BOX = Param("box", "array", "A box round what to keep, [x0, y0, x1, y1] in the picture's pixels. Points, a box or both.", False)
FRAME = Param("frame", "integer", "Videos only: the frame to mask, from 0. Leave out for a picture.", False)
MODEL = Param("model", "string", "sam21-tiny or sam21-base-plus; empty for Base Plus when it is installed on a computer with 12 GB of memory or more, else Tiny.", False, 40)
SHAPE = (
    Param("invert", "boolean", "Keep everything but the object.", False),
    Param("grow", "integer", "Grow (up to 64) or shrink (down to -64) the mask by this many pixels.", False),
    Param("feather", "number", "Soften the edge over this many pixels, 0 to 64.", False),
)


def _shape(invert, grow, feather) -> dict:
    return {k: v for k, v in (("invert", invert), ("grow", grow), ("feather", feather)) if v is not None}


def _frame(frame) -> int:
    return -1 if frame is None else int(frame)


@command(
    "mask.make",
    "Make Mask",
    "Cut out an object of a picture or a video frame with SAM 2.1 from clicks and a box, and keep it as a mask of the item. The first mask of a picture takes a few seconds while SAM reads it; later ones are quick.",
    params=(ITEM, POINTS, BOX, FRAME, MODEL, Param("name", "string", "The mask's name; empty for Mask 1, Mask 2 and so on.", False, 60), *SHAPE),
    unlocked=True,
)
def make(doc, item: str, points=None, box=None, frame=None, model: str = "", name: str = "", invert=None, grow=None, feather=None) -> dict:
    from app.masks import segment
    from app.project.store import ProjectError

    try:
        return {"mask": segment.make(item, points, box, _frame(frame), model.strip(), name, _shape(invert, grow, feather))}
    except (segment.MaskError, ProjectError, ValueError) as exc:
        raise CommandError(str(exc))


@command(
    "mask.redo",
    "Redo Mask",
    "Make an existing mask again from new clicks and a box, keeping its id, name and shape.",
    params=(ITEM, Param("mask", "string", "The mask's id from project.list.", True, 20), POINTS, BOX),
    unlocked=True,
)
def redo(doc, item: str, mask: str, points=None, box=None) -> dict:
    from app.masks import segment
    from app.project.store import ProjectError, project

    try:
        record = project().mask(item, mask)
        made = segment.make(item, points, box, int(record.get("frame", -1)), record.get("model") or "", record["name"],
                            {k: record.get(k) for k in ("invert", "grow", "feather")}, mask_id=mask)
        return {"mask": made}
    except (segment.MaskError, ProjectError, ValueError) as exc:
        raise CommandError(str(exc))


@command(
    "mask.shape",
    "Shape Mask",
    "Rename a mask, or change its Invert, Grow and Feather, without running SAM again.",
    params=(ITEM, Param("mask", "string", "The mask's id from project.list.", True, 20), Param("name", "string", "A new name.", False, 60), *SHAPE),
    unlocked=True,
)
def shape(doc, item: str, mask: str, name=None, invert=None, grow=None, feather=None) -> dict:
    from app.masks import segment
    from app.project.store import ProjectError

    try:
        return {"mask": segment.reshape(item, mask, _shape(invert, grow, feather), name)}
    except (segment.MaskError, ProjectError, ValueError) as exc:
        raise CommandError(str(exc))


@command(
    "mask.remove",
    "Remove Mask",
    "Remove a mask and its files from the item. Depth files already written with it are kept.",
    params=(ITEM, Param("mask", "string", "The mask's id from project.list.", True, 20)),
    unlocked=True,
)
def remove(doc, item: str, mask: str) -> dict:
    from app.project.store import ProjectError, project

    try:
        return {"removed": project().drop_mask(item, mask)}
    except ProjectError as exc:
        raise CommandError(str(exc))


@command(
    "mask.track",
    "Follow Mask Through Video",
    "Follow a video's mask from the frame it was drawn on through a range of frames. With the torch runtime and a SAM 2.1 video model it uses SAM 2.1's memory; otherwise each frame is masked again from the last one. Answers at once; mask events and mask.status carry the progress. About 3 seconds a frame on a CPU.",
    params=(
        ITEM,
        Param("mask", "string", "The mask's id from project.list; it must have been drawn on a frame of this video.", True, 20),
        Param("first", "integer", "The first frame of the range, from 0. Default 0.", False),
        Param("last", "integer", "The last frame of the range; -1 or empty for the end. At most 600 frames at a time.", False),
        Param("model", "string", "sam21-tiny-video or sam21-base-plus-video; empty for the installed one, or re-prompting when neither is.", False, 40),
    ),
    unlocked=True,
)
def track_mask(doc, item: str, mask: str, first: int = 0, last: int = -1, model: str = "") -> dict:
    from app.masks import track
    from app.project.store import ProjectError

    try:
        return track.start(item, mask, int(first), int(last), model.strip())
    except (track.TrackError, ProjectError, ValueError) as exc:
        raise CommandError(str(exc))


@command("mask.stop", "Stop Following Mask", "Stop the mask being followed through a video after the frame it is on; the unfinished track is discarded and an earlier one is kept.", unlocked=True)
def stop_track(doc) -> dict:
    from app.masks import track

    return track.stop()


@command("mask.status", "Mask Following Status", "Which mask is being followed through a video now, and how far it has got.", read_only=True)
def track_status(doc) -> dict:
    from app.masks import track

    return track.status()


@command(
    "mask.list",
    "List Masks",
    "The masks of one item, or of every item when item is empty, with which mask model would run now.",
    params=(Param("item", "string", "The item's id; empty for every item.", False, 20),),
    read_only=True,
)
def listing(doc, item: str = "") -> dict:
    from app.masks import segment
    from app.project.store import project

    masks = project().snapshot()["masks"]
    if item:
        project().item(item)
        masks = {item: masks.get(item, [])}
    return {"masks": masks, "model": segment.default_model()}
