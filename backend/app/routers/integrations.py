import io
import sys
import zipfile
from pathlib import Path

from fastapi import APIRouter, HTTPException
from fastapi.responses import Response

from app.core import config

router = APIRouter(tags=["integrations"])


def blender_addon_dir() -> Path | None:
    base = getattr(sys, "_MEIPASS", None)
    root = Path(base) / "integrations" if base else config.REPO_DIR / "integrations"
    folder = root / "blender" / "formdepth_link"
    return folder if (folder / "blender_manifest.toml").is_file() else None


def blender_zip() -> bytes:
    folder = blender_addon_dir()
    if folder is None:
        raise FileNotFoundError("The Blender add-on is not in this build.")
    buffer = io.BytesIO()
    with zipfile.ZipFile(buffer, "w", zipfile.ZIP_DEFLATED) as archive:
        for path in sorted(folder.rglob("*")):
            if path.is_file() and "__pycache__" not in path.parts and path.suffix != ".pyc":
                archive.write(path, path.relative_to(folder).as_posix())
    return buffer.getvalue()


@router.get("/integrations/blender")
def blender_addon() -> Response:
    try:
        data = blender_zip()
    except FileNotFoundError as exc:
        raise HTTPException(status_code=404, detail=str(exc))
    name = "formdepth_link-%s.zip" % config.VERSION
    return Response(data, media_type="application/zip", headers={"Content-Disposition": 'attachment; filename="%s"' % name})
