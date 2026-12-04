from app.cmd.registry import CommandError, Param, command
from app.project.store import ProjectError, project

ITEM = Param("item", "string", "The item's id, as project.list gives it (for example i3).", True, 20)


@command(
    "project.list",
    "List Pictures",
    "List the project's pictures with their size, and the depth results made for each (model, input size, files, range).",
    read_only=True,
)
def list_items(doc) -> dict:
    return project().snapshot()


@command(
    "project.add",
    "Add Picture",
    "Copy a picture from a path on this computer into the project. PNG, JPEG, WebP, BMP and TIFF are read.",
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
