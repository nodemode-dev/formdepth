from app.cmd.registry import CommandError, Param, command
from app.depth import runtime
from app.models import catalogue, download, licences, store

ID = Param("id", "string", "The model's id, as model.list gives it (for example da3-small).", True, 60)


def _model(id: str):
    found = catalogue.find(id)
    if found is None:
        raise CommandError("There is no model %s. model.list gives every id." % id)
    return found


def _entry(model) -> dict:
    out = model.entry()
    out.update(store.state(model))
    out["accepted"] = licences.accepted(model)
    out["downloading"] = download.running(model.id)
    out["runtimeReady"] = runtime.ready(model.runner)
    out["needs"] = "onnx" if runtime.RUNNERS[model.runner] == "onnx" else "torch"
    return out


@command(
    "model.list",
    "List Models",
    "List every model in the catalogue with its licence, its group (free to use or your choice), its size, whether its licence is accepted, whether it is installed, which runtime it needs (onnx or torch) and whether that runtime is ready (runtimeReady; when false, runtime.install adds PyTorch).",
    read_only=True,
)
def list_models(doc) -> dict:
    return {"models": [_entry(m) for m in catalogue.MODELS]}


@command(
    "model.get",
    "Show Model",
    "Show one model's catalogue entry, its Hugging Face revision and files, and its state on this computer.",
    params=(ID,),
    read_only=True,
)
def get(doc, id: str) -> dict:
    return {"model": _entry(_model(id))}


@command(
    "model.download",
    "Download Model",
    "Download a model's files from its publisher's Hugging Face repository at the pinned revision, checking each file's SHA-256. Runs in the background; model events report progress. A your-choice model is refused with licence_not_accepted until the person accepts its licence.",
    params=(ID,),
    asks=True,
    idempotent=True,
    open_world=True,
)
def download_model(doc, id: str) -> dict:
    model = _model(id)
    try:
        return download.start(model)
    except licences.NotAccepted as exc:
        raise CommandError(str(exc))


@command(
    "model.cancel",
    "Cancel Model Download",
    "Stop a model's download. What arrived is kept, and the next download continues from there.",
    params=(ID,),
)
def cancel(doc, id: str) -> dict:
    return download.cancel(_model(id))


@command(
    "model.remove",
    "Remove Model",
    "Delete a model's downloaded files from this computer. Its licence acceptance, if any, is kept.",
    params=(ID,),
)
def remove(doc, id: str) -> dict:
    try:
        return download.remove(_model(id))
    except ValueError as exc:
        raise CommandError(str(exc))


@command(
    "model.accept_licence",
    "Accept Model Licence",
    "Record that the person read and accepts a your-choice model's licence, so it may be downloaded and run. Only the person can do this, from the Models page.",
    params=(ID, Param("licence", "string", "The licence's name exactly as the model lists it, typed back as a check (for example CC BY-NC 4.0).", True, 40)),
    window_only=True,
)
def accept_licence(doc, id: str, licence: str) -> dict:
    model = _model(id)
    name = model.entry()["licence"]
    if model.group == catalogue.FREE:
        return {"id": model.id, "licence": name, "needed": False}
    if licence.strip() != name:
        raise CommandError("%s is under %s, not %s. Nothing was recorded." % (model.title, name, licence.strip()))
    entry = licences.record(model)
    return {"id": model.id, "licence": name, "needed": True, "accepted": entry}


@command(
    "model.withdraw_licence",
    "Withdraw Model Licence",
    "Take back the acceptance of a your-choice model's licence. Its files stay until removed, but it will not run or download until accepted again.",
    params=(ID,),
    window_only=True,
)
def withdraw_licence(doc, id: str) -> dict:
    model = _model(id)
    return {"id": model.id, "withdrawn": licences.withdraw(model)}
