from app.cmd.registry import CommandError, Param, command
from app.project.store import ProjectError, project

ITEM = Param("item", "string", "The item's id, as project.list gives it (for example i3).", True, 20)


@command(
    "project.list",
    "List Pictures",
    "List the project's pictures and videos with their size, the depth results made for each (model, input size, files, range) and their masks (prompts, shape, the frames a video mask was followed through).",
    read_only=True,
)
def list_items(doc) -> dict:
    return project().snapshot()


@command(
    "project.add",
    "Add Picture",
    "Copy a picture or a video from a path on this computer into the project. Pictures: PNG, JPEG, WebP, BMP, TIFF. Videos (MP4, MOV, M4V, WebM, MKV, AVI) need FFmpeg; their frames are read once on adding, which takes a few seconds per minute of video.",
    params=(Param("path", "string", "The picture's path; ~ is the home folder.", True, 1024),),
)
def add(doc, path: str) -> dict:
    try:
        return {"item": project().add_path(path)}
    except ProjectError as exc:
        raise CommandError(str(exc))


@command(
    "project.remove",
    "Remove Picture",
    "Remove a picture and every result made for it from the project. The original file elsewhere is not touched.",
    params=(ITEM,),
)
def remove(doc, item: str) -> dict:
    try:
        return {"removed": project().remove(item)}
    except ProjectError as exc:
        raise CommandError(str(exc))


@command("project.clear", "Clear Project", "Remove every picture and result from the project. Original files elsewhere are not touched.")
def clear(doc) -> dict:
    return {"removed": project().clear()}
