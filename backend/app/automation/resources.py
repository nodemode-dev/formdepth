import sys
from pathlib import Path

SCHEME = "formdepth://"
DOCS = (
    ("docs/manual", "docs/MANUAL.md", "FormDepth manual", "How to use FormDepth's window, part by part."),
    ("docs/changelog", "CHANGELOG.md", "What changed", "What each FormDepth version added, for people and developers."),
    ("docs/release", "docs/RELEASE.md", "Releasing FormDepth", "How a FormDepth version is checked, tagged and released."),
)
PACKS = (
    ("formdepth-driving", "Driving FormDepth", "The skill pack for operating FormDepth through these tools: order of operations and traps."),
    ("formdepth-blender", "FormDepth to Blender and FormSculpt", "The skill pack for the Blender and FormSculpt hand-offs."),
)


def _root() -> Path:
    from app.core import config

    base = getattr(sys, "_MEIPASS", None)
    return Path(base) if base else config.REPO_DIR


def _entries() -> list[tuple[str, Path, str, str]]:
    root = _root()
    docs = (root / "docs_bundle") if getattr(sys, "_MEIPASS", None) else root
    out = [(SCHEME + key, docs / rel, title, text) for key, rel, title, text in DOCS]
    for pack, title, text in PACKS:
        out.append((SCHEME + "skills/%s/SKILL.md" % pack, root / "skills" / pack / "SKILL.md", title, text))
        folder = root / "skills" / pack / "sub-skills"
        for sub in sorted(folder.glob("*/SUB-SKILL.md")) if folder.is_dir() else []:
            out.append((SCHEME + "skills/%s/sub-skills/%s/SUB-SKILL.md" % (pack, sub.parent.name), sub, "%s: %s" % (title, sub.parent.name.replace("-", " ")), "A sub-skill of %s." % pack))
    return out


def listing() -> list[dict]:
    return [{"uri": uri, "name": uri[len(SCHEME):], "title": title, "description": text, "mimeType": "text/markdown"} for uri, path, title, text in _entries() if path.is_file()]


def read(uri: str) -> dict | None:
    for known, path, _, _ in _entries():
        if known == uri and path.is_file():
            return {"uri": uri, "mimeType": "text/markdown", "text": path.read_text(encoding="utf-8")}
    return None
