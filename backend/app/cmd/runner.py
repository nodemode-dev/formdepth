from app.cmd import registry
from app.cmd.registry import CommandError
from app.core import config
from app.doc.document import document

MODEL_WORK = {"depth.run", "depth.develop", "depth.normals", "depth.camera", "mask.make", "mask.redo", "mask.shape", "mask.track", "geometry.export",
              "video.export", "video.probe", "export.result", "runtime.install", "model.download"}
OTHER_APPS = {"bridge.send_blender", "bridge.send_formsculpt", "bridge.send_formvis", "bridge.send_formvfx", "bridge.formvfx_renders"}


def android_refusal(name: str, title: str) -> str | None:
    if not config.is_android():
        return None
    if name in MODEL_WORK:
        from app.depth import runtime

        return runtime.ANDROID
    if name in OTHER_APPS:
        return config.not_on_android("%s (handing results to another app)" % title)
    return None


def run(name: str, params=None) -> dict:
    entry = registry.resolve(name)
    if entry is None:
        raise LookupError("There is no command %s. The catalogue lists every command." % name)
    refused = android_refusal(entry.name, entry.title)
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
