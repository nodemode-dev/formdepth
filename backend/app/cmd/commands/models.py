from app.cmd.registry import CommandError, Param, command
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
    return out


@command(
    "model.list",
    "List Models",
    "List every model in the catalogue with its licence, its group (free to use or your choice), its size, whether its licence is accepted and whether it is installed.",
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
