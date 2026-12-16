from app.cmd import registry
from app.cmd.registry import CommandError
from app.core import config
from app.doc.document import document

NOT_ON_ANDROID = {"mask.track": "Following a mask through a video", "video.export": "Exporting video", "video.probe": "Reading video",
                  "runtime.install": "Installing PyTorch"}
OTHER_APPS = {"bridge.send_blender", "bridge.send_formsculpt", "bridge.send_formvis", "bridge.send_formvfx", "bridge.formvfx_renders"}


def android_refusal(name: str, title: str, params=None) -> str | None:
    if not config.is_android():
        return None
    if name in NOT_ON_ANDROID:
        return config.not_on_android(NOT_ON_ANDROID[name])
    if name == "model.download":
        from app.depth import runtime
        from app.models import catalogue

        model = catalogue.find(str((params or {}).get("id") or ""))
        return None if model is None or runtime.available(model.runner) else runtime.ANDROID
    if name in OTHER_APPS:
        return config.not_on_android("%s (handing results to another app)" % title)
    return None


def run(name: str, params=None) -> dict:
    entry = registry.resolve(name)
    if entry is None:
        raise LookupError("There is no command %s. The catalogue lists every command." % name)
    refused = android_refusal(entry.name, entry.title, params if isinstance(params, dict) else None)
    if refused:
        raise CommandError(refused)
    clean = entry.clean(params)
    doc = document()
    if entry.unlocked:
        result = entry.run(doc, **clean)
    elif entry.read_only:
        with doc.lock:
            result = entry.run(doc, **clean)
    else:
        result = doc.change(entry.title, lambda d: entry.run(d, **clean))
    return {"ok": True, "command": entry.name, "result": result, "revision": doc.revision}


def undo(steps: int = 1) -> dict:
    return document().undo(steps)


def redo(steps: int = 1) -> dict:
    return document().redo(steps)


__all__ = ["CommandError", "redo", "run", "undo"]
