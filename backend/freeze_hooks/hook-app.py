import importlib.util
import sys
from importlib import metadata
from pathlib import Path

from packaging.requirements import InvalidRequirement, Requirement
from packaging.utils import canonicalize_name
from PyInstaller.utils.hooks import collect_submodules

SKIP = {
    "__phello__", "_tkinter", "antigravity", "ensurepip", "idlelib", "lib2to3", "pydoc_data",
    "test", "tests", "this", "tkinter", "turtle", "turtledemo",
}
LISTS = ("requirements.txt", "requirements-ml.txt")
LEFT_OUT = {"torch", "torchvision", "scipy"}


def _keep(sub: str) -> bool:
    return not any(part in SKIP for part in sub.split("."))


def _module(name: str) -> list[str]:
    if name in SKIP or name in LEFT_OUT:
        return []
    try:
        spec = importlib.util.find_spec(name)
    except (ImportError, ValueError):
        return []
    if spec is None:
        return []
    if spec.submodule_search_locations:
        return collect_submodules(name, filter=_keep)
    return [name]


def _standard_library() -> list[str]:
    names: list[str] = []
    for name in sorted(sys.stdlib_module_names):
        names += _module(name)
    return names


def _listed() -> list[Requirement]:
    found: list[Requirement] = []
    backend = Path(__file__).resolve().parents[1]
    for name in LISTS:
        for line in (backend / name).read_text(encoding="utf-8").splitlines():
            text = line.split("#", 1)[0].strip()
            if not text:
                continue
            try:
                found.append(Requirement(text))
            except InvalidRequirement:
                continue
    return found


def _distributions() -> set[str]:
    seen: set[str] = set()
    todo = [(req, set(req.extras)) for req in _listed()]
    while todo:
        req, extras = todo.pop()
        if req.marker and not any(req.marker.evaluate({"extra": e}) for e in (extras or {""})):
            continue
        key = canonicalize_name(req.name)
        if key in seen or key in LEFT_OUT:
            continue
        try:
            dist = metadata.distribution(req.name)
        except metadata.PackageNotFoundError:
            continue
        seen.add(key)
        for text in dist.requires or []:
            try:
                todo.append((Requirement(text), set(req.extras) | {""}))
            except InvalidRequirement:
                continue
    return seen


def _packages() -> list[str]:
    wanted = _distributions()
    names: list[str] = []
    for top, dists in sorted(metadata.packages_distributions().items()):
        if any(canonicalize_name(d) in wanted for d in dists):
            names += _module(top)
    return names


hiddenimports = _standard_library() + _packages()
