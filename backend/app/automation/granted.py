import os
from pathlib import Path

from app.core import config

OUTPUT = "agent-output"
PATHS = {
    "project.add": ("path", "read"),
    "video.probe": ("path", "read"),
    "export.result": ("folder", "write"),
    "geometry.export": ("folder", "write"),
    "video.export": ("folder", "write"),
    "bridge.send_formsculpt": ("folder", "handoff"),
}


def output_folder() -> Path:
    folder = config.data_dir() / OUTPUT
    folder.mkdir(mode=0o700, parents=True, exist_ok=True)
    try:
        os.chmod(folder, 0o700)
    except OSError:
        pass
    return folder


def folders() -> list[Path]:
    return [output_folder().resolve()]


def _inside(target: Path) -> bool:
    out = output_folder().resolve()
    return target == out or out in target.parents


def _where() -> str:
    return ", ".join(str(f) for f in folders())


def _taken(target: Path) -> str | None:
    if target == output_folder().resolve():
        return "%s is the agent folder itself; name a new folder inside it for each export, so an agent never writes over a file." % target
    if target.exists() and (not target.is_dir() or any(target.iterdir())):
        return "%s already exists and is not empty, and an agent never writes over a file: name a new folder inside %s." % (target, _where())
    return None


def refusal(name: str, params) -> str | None:
    entry = PATHS.get(name)
    if entry is None or not isinstance(params, dict):
        return None
    field, mode = entry
    if field not in params:
        return None
    given = params[field]
    if mode == "handoff":
        return "%s of %s is chosen by the person: leave it out and FormDepth finds the hand-off folder itself." % (field, name)
    if not isinstance(given, str) or not given.strip():
        return "%s of %s must be a full path inside a folder an agent may use: %s." % (field, name, _where())
    target = Path(given).expanduser()
    if given != given.strip() or ".." in target.parts:
        return "%s of %s must be a plain full path, with no spaces around it and no '..' in it." % (field, name)
    if not target.is_absolute():
        return "%s of %s must be a full path inside a folder an agent may use: %s." % (field, name, _where())
    target = target.resolve()
    if not _inside(target):
        return ("%s is outside the folders an agent may use, so nothing was asked and nothing changed. An agent may %s files only in %s; "
                "ask the person to add the picture from the window, or copy it into the agent folder." % (target, mode, _where()))
    return _taken(target) if mode == "write" else None
