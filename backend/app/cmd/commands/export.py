import shutil
from pathlib import Path

from app.cmd.registry import CommandError, Param, command
from app.project.store import project


@command(
    "export.result",
    "Export Depth Maps",
    "Copy the files of one depth result (or every result of an item) out of the project into a folder on this computer. Files of the same name there are replaced.",
    params=(
        Param("item", "string", "The item's id from project.list.", True, 20),
        Param("folder", "string", "The folder to copy into; it is made when missing. ~ is the home folder.", True, 1024),
        Param("result", "string", "The result's id from project.list (model@size, for example da3-small@504). Empty means every result of the item.", False, 80),
        Param("preview", "boolean", "Also copy the 8-bit preview the window shows. Default false.", False),
    ),
)
def export_result(doc, item: str, folder: str, result: str = "", preview: bool = False) -> dict:
    target = Path(folder.strip()).expanduser()
    if not folder.strip() or not target.is_absolute():
        raise CommandError("The folder to copy into must be a full path, such as one the folder picker gives.")
    snapshot = project().snapshot()
    if not any(i["id"] == item for i in snapshot["items"]):
        raise CommandError("There is no item %s. project.list gives every id." % item)
    made = snapshot["results"].get(item, [])
    chosen = [r for r in made if not result or r["id"] == result.strip()]
    if not chosen:
        raise CommandError("Item %s has no result %s. depth.run makes one." % (item, result or "yet"))
    try:
        target.mkdir(parents=True, exist_ok=True)
    except OSError as exc:
        raise CommandError("The folder %s could not be made: %s." % (target, exc.strerror or exc))
    copied = []
    for entry in chosen:
        for fmt, path in entry["files"].items():
            if fmt == "png8" and not preview and entry.get("preview") == path:
                continue
            source = Path(path)
            if not source.is_file():
                raise CommandError("%s is missing from the project; run depth.run again for %s." % (source.name, entry["id"]))
            stem, _, tail = source.name.partition("_depth")
            name = "%s_%s_depth%s" % (stem, entry["id"].replace("@", "-"), tail)
            try:
                shutil.copyfile(source, target / name)
            except OSError as exc:
                raise CommandError("%s could not be copied to %s: %s." % (source.name, target, exc.strerror or exc))
            copied.append(str(target / name))
    return {"folder": str(target), "files": copied}
