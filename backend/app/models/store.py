import json
import os
from pathlib import Path

from app.core import config
from app.models.catalogue import Model

MARK = "verified.json"


def root() -> Path:
    raw = os.environ.get("FORMDEPTH_MODELS_DIR")
    base = Path(raw).expanduser() if raw else config.data_dir() / "models"
    base.mkdir(parents=True, exist_ok=True)
    return base


def folder(model: Model) -> Path:
    return root() / model.id / model.revision


def path(model: Model, rel: str) -> Path:
    return folder(model).joinpath(*rel.split("/"))


def part(model: Model, rel: str) -> Path:
    target = path(model, rel)
    return target.with_name(target.name + ".part")


def _mark(model: Model) -> dict:
    try:
        data = json.loads((folder(model) / MARK).read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return {}
    return data if isinstance(data, dict) else {}


def mark_verified(model: Model, rel: str) -> None:
    seen = _mark(model)
    seen[rel] = next(f.sha256 for f in model.files if f.path == rel)
    target = folder(model) / MARK
    target.parent.mkdir(parents=True, exist_ok=True)
    temp = target.with_name(MARK + ".part")
    temp.write_text(json.dumps(seen, indent=2) + "\n", encoding="utf-8")
    os.replace(temp, target)


def file_ready(model: Model, rel: str) -> bool:
    want = next(f for f in model.files if f.path == rel)
    target = path(model, rel)
    return target.is_file() and target.stat().st_size == want.size and _mark(model).get(rel) == want.sha256


def installed(model: Model) -> bool:
    return all(file_ready(model, f.path) for f in model.files)


def have(model: Model) -> int:
    total = 0
    for f in model.files:
        if file_ready(model, f.path):
            total += f.size
            continue
        temp = part(model, f.path)
        if temp.is_file():
            total += min(temp.stat().st_size, f.size)
    return total


def state(model: Model) -> dict:
    return {"installed": installed(model), "have": have(model), "folder": str(folder(model))}
