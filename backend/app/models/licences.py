import json
import os
import threading
import time

from app.core import config
from app.models.catalogue import FREE, Model

FILE_NAME = "licences.json"
_lock = threading.Lock()


def _path():
    return config.data_dir() / FILE_NAME


def _read() -> dict:
    try:
        data = json.loads(_path().read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return {}
    return data if isinstance(data, dict) else {}


def _key(model: Model) -> str:
    return "%s@%s" % (model.id, model.revision)


def accepted(model: Model) -> bool:
    if model.group == FREE:
        return True
    with _lock:
        return _key(model) in _read()


def record(model: Model) -> dict:
    with _lock:
        seen = _read()
        entry = {"licence": model.licence, "repo": model.repo, "at": time.strftime("%Y-%m-%dT%H:%M:%S%z")}
        seen[_key(model)] = entry
        target = _path()
        temp = target.with_name(FILE_NAME + ".part")
        temp.write_text(json.dumps(seen, indent=2) + "\n", encoding="utf-8")
        os.replace(temp, target)
        return entry


def withdraw(model: Model) -> bool:
    with _lock:
        seen = _read()
        if seen.pop(_key(model), None) is None:
            return False
        target = _path()
        temp = target.with_name(FILE_NAME + ".part")
        temp.write_text(json.dumps(seen, indent=2) + "\n", encoding="utf-8")
        os.replace(temp, target)
        return True


class NotAccepted(PermissionError):
    code = "licence_not_accepted"

    def __init__(self, model: Model) -> None:
        super().__init__(
            "licence_not_accepted: %s is under %s, which is the person's choice. Nothing was downloaded or run. Ask the person to read the licence and accept it in FormDepth's Models page; an agent cannot accept it for them."
            % (model.title, model.entry()["licence"])
        )


def require(model: Model) -> None:
    if not accepted(model):
        raise NotAccepted(model)
