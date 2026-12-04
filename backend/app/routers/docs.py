import sys
from pathlib import Path

from fastapi import APIRouter, HTTPException
from fastapi.responses import Response

from app.core import config

router = APIRouter(tags=["docs"])

DOCS = {"manual": "docs/MANUAL.md", "release": "docs/RELEASE.md", "changelog": "CHANGELOG.md"}


def docs_root() -> Path:
    base = getattr(sys, "_MEIPASS", None)
    return Path(base) / "docs_bundle" if base else config.REPO_DIR


@router.get("/docs/{name}")
def read_doc(name: str) -> Response:
    rel = DOCS.get(name)
    if rel is None:
        raise HTTPException(status_code=404, detail="The window's documents are %s." % ", ".join(DOCS))
    path = docs_root() / rel
    try:
        text = path.read_text(encoding="utf-8")
    except OSError:
        raise HTTPException(status_code=404, detail="%s is not in this build." % rel)
    return Response(text, media_type="text/markdown; charset=utf-8", headers={"Cache-Control": "no-store"})
