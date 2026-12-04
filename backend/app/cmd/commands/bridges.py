from app.cmd.registry import CommandError, Param, command


@command(
    "bridge.formvfx_status",
    "FormVFX Link Status",
    "Say whether FormVFX is running on this computer and where, so depth can be sent to it.",
    read_only=True,
)
def formvfx_status(doc) -> dict:
    from app.bridges import formvfx

    return formvfx.find()


@command(
    "bridge.formvfx_renders",
    "FormVFX Renders",
    "List the movies and stills FormVFX has finished rendering this session, newest first, so one can be added to the project with project.add and given depth. Image sequences are left out: add their movie instead.",
    read_only=True,
)
def formvfx_renders(doc) -> dict:
    from app.bridges import formvfx

    try:
        return formvfx.renders()
    except formvfx.Unreachable as exc:
        raise CommandError(str(exc))


def _picture_file(found: dict, what: str) -> str:
    developed = (found.get("developed") or {}).get("files", {})
    files = found.get("files", {})
    if what == "colour":
        for pool in (developed, files):
            if "colour" in pool:
                return pool["colour"]
        raise CommandError("This depth map has no colour file yet: develop it with the colour format, then send it.")
    for pool in (developed, files):
        for fmt in ("png16", "tiff32", "png8"):
            if fmt in pool:
                return pool[fmt]
    raise CommandError("This depth map has no file to send.")


@command(
    "bridge.send_formvfx",
    "Send to FormVFX",
    "Import a depth map, its colour version, the original picture or a video's depth sequence into the running FormVFX's open composition. FormVFX asks the person to allow it; the outcome arrives as a bridge event.",
    params=(
        Param("item", "string", "The item's id from project.list.", True, 20),
        Param("result", "string", "The result's id (model@size); not needed when what is picture.", False, 80),
        Param("what", "string", "depth (the developed 16-bit map when there is one), colour, or picture. For a video result, depth sends the whole 16-bit sequence. Default depth.", False, 10),
    ),
)
def send_formvfx(doc, item: str, result: str = "", what: str = "depth") -> dict:
    import shutil
    from pathlib import Path

    from app.bridges import formvfx
    from app.depth import adjust
    from app.project.store import ProjectError, project

    if what not in ("depth", "colour", "picture"):
        raise CommandError("what is depth, colour or picture, not %s." % what)
    try:
        store = project()
        entry = store.item(item)
        fps = float(entry.get("fps") or 25)
        if what == "picture":
            return formvfx.send([str(store.source(item))], False, entry["name"], fps)
        found = next((r for r in store.snapshot()["results"].get(item, []) if r["id"] == result), None)
        if found is None:
            raise ProjectError("Item %s has no result %s." % (item, result))
        if found.get("video"):
            if what == "colour":
                raise CommandError("Send a video's colour depth as a video: export it with video.export, then import that file in FormVFX.")
            from app.video import export as exporting

            folder = Path(found["preview"]).parent.parent / "handoff"
            shutil.rmtree(folder, ignore_errors=True)
            made = exporting.export(item, result, str(folder), "png16", adjust.Settings(), "")
            return formvfx.send([made["files"][0]], True, "%s depth" % entry["name"], fps)
        return formvfx.send([_picture_file(found, what)], False, "%s %s" % (entry["name"], what), fps)
    except (ProjectError, ValueError, formvfx.Unreachable) as exc:
        raise CommandError(str(exc))
