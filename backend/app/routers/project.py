from pathlib import Path
from urllib.parse import unquote

from fastapi import APIRouter, HTTPException, Request
from fastapi.concurrency import run_in_threadpool
from fastapi.responses import FileResponse

from app.project.store import MAX_BYTES, ProjectError, project

router = APIRouter(tags=["project"])
TYPES = {".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".webp": "image/webp", ".bmp": "image/bmp", ".tif": "image/tiff", ".tiff": "image/tiff"}


@router.get("/project")
def snapshot() -> dict:
    return project().snapshot()


@router.post("/project/items")
async def upload(request: Request) -> dict:
    name = unquote(request.headers.get("x-file-name", "")).strip()
    if not name:
        raise HTTPException(status_code=422, detail="A dropped picture needs its file name in X-File-Name.")
    size = request.headers.get("content-length", "")
    if size.isdigit() and int(size) > MAX_BYTES:
        raise HTTPException(status_code=413, detail="%s is larger than %d MB." % (name, MAX_BYTES >> 20))
    data = bytearray()
    async for chunk in request.stream():
        data += chunk
        if len(data) > MAX_BYTES:
            raise HTTPException(status_code=413, detail="%s is larger than %d MB." % (name, MAX_BYTES >> 20))
    try:
        return {"item": await run_in_threadpool(project().add_bytes, name, bytes(data))}
    except ProjectError as exc:
        raise HTTPException(status_code=422, detail=str(exc))


def _file(path: Path) -> FileResponse:
    if not path.is_file():
        raise HTTPException(status_code=404, detail="%s is not in the project." % path.name)
    return FileResponse(path, media_type=TYPES.get(path.suffix.lower(), "application/octet-stream"), headers={"Cache-Control": "no-store"})


@router.get("/project/items/{item}/source")
def source(item: str) -> FileResponse:
    try:
        return _file(project().source(item))
    except ProjectError as exc:
        raise HTTPException(status_code=404, detail=str(exc))


@router.get("/project/items/{item}/results/{result}/preview")
def preview(item: str, result: str) -> FileResponse:
    made = project().snapshot()["results"].get(item, [])
    entry = next((r for r in made if r["id"] == result), None)
    if entry is None:
        raise HTTPException(status_code=404, detail="Item %s has no result %s." % (item, result))
    path = Path(entry["preview"])
    if project().item_dir(item) not in path.parents:
        raise HTTPException(status_code=404, detail="That preview is not in the project.")
    return _file(path)
