import tempfile
from pathlib import Path
from urllib.parse import unquote

from fastapi import APIRouter, HTTPException, Request
from fastapi.concurrency import run_in_threadpool
from fastapi.responses import FileResponse, Response

from app.project.store import ProjectError, project, upload_cap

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
    cap = upload_cap(name)
    too_large = "%s is larger than %d MB." % (name, cap >> 20)
    size = request.headers.get("content-length", "")
    if size.isdigit() and int(size) > cap:
        raise HTTPException(status_code=413, detail=too_large)
    store = project()
    try:
        store.folder.mkdir(parents=True, exist_ok=True)
        with tempfile.TemporaryDirectory(prefix=".upload-", dir=store.folder) as holding:
            upload_path = Path(holding) / "upload"
            got = 0
            with open(upload_path, "wb") as out:
                async for chunk in request.stream():
                    got += len(chunk)
                    if got > cap:
                        raise HTTPException(status_code=413, detail=too_large)
                    await run_in_threadpool(out.write, chunk)
            return {"item": await run_in_threadpool(store.add_file, name, upload_path)}
    except ProjectError as exc:
        raise HTTPException(status_code=422, detail=str(exc))
    except OSError as exc:
        raise HTTPException(status_code=507, detail="%s could not be saved (%s)." % (name, exc.strerror or type(exc).__name__))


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


@router.get("/project/items/{item}/frames/{index}")
def frame(item: str, index: int) -> FileResponse:
    from app.video import frames

    try:
        entry = project().item(item)
    except ProjectError as exc:
        raise HTTPException(status_code=404, detail=str(exc))
    if entry.get("kind") != "video":
        raise HTTPException(status_code=404, detail="%s is not a video." % entry["name"])
    if not 0 <= index < int(entry.get("frames") or 0):
        raise HTTPException(status_code=404, detail="%s has frames 0 to %d." % (entry["name"], int(entry.get("frames") or 1) - 1))
    return _file(frames.frame_path(project().item_dir(item), index))


@router.get("/project/items/{item}/results/{result}/frames/{index}")
def depth_frame(item: str, result: str, index: int) -> FileResponse:
    made = project().snapshot()["results"].get(item, [])
    entry = next((r for r in made if r["id"] == result and r.get("video")), None)
    if entry is None:
        raise HTTPException(status_code=404, detail="Item %s has no video result %s." % (item, result))
    if not entry["first"] <= index <= entry["last"]:
        raise HTTPException(status_code=404, detail="%s has depth for frames %d to %d." % (result, entry["first"], entry["last"]))
    path = Path(entry["preview"] % (index + 1))
    if project().item_dir(item) not in path.parents:
        raise HTTPException(status_code=404, detail="That frame is not in the project.")
    return _file(path)


@router.get("/project/items/{item}/results/{result}/preview")
async def preview(item: str, result: str, smooth: float = 0.0):
    made = project().snapshot()["results"].get(item, [])
    entry = next((r for r in made if r["id"] == result), None)
    if entry is None:
        raise HTTPException(status_code=404, detail="Item %s has no result %s." % (item, result))
    path = Path(entry["preview"])
    if project().item_dir(item) not in path.parents:
        raise HTTPException(status_code=404, detail="That preview is not in the project.")
    if smooth <= 0:
        return _file(path)
    if smooth > 24:
        raise HTTPException(status_code=422, detail="smooth is from 0 to 24.")
    key = (item, result, entry.get("at", ""), round(smooth, 2))
    data = _smoothed.get(key)
    if data is None:
        data = await run_in_threadpool(_smooth_preview, entry, smooth)
        if len(_smoothed) >= 16:
            _smoothed.clear()
        _smoothed[key] = data
    return Response(data, media_type="image/png", headers={"Cache-Control": "no-store"})


_smoothed: dict = {}
_normal_views: dict = {}


@router.get("/project/items/{item}/results/{result}/normals")
async def normals_view(item: str, result: str):
    made = project().snapshot()["results"].get(item, [])
    entry = next((r for r in made if r["id"] == result), None)
    record = (entry or {}).get("normalMap") or {}
    path = Path(record.get("file") or "")
    if entry is None or not record or not path.is_file() or project().item_dir(item) not in path.parents:
        raise HTTPException(status_code=404, detail="%s has no normal map yet; make one with depth.normals." % result)
    key = (item, result, record.get("at", ""))
    data = _normal_views.get(key)
    if data is None:
        data = await run_in_threadpool(_eight_bit, path)
        if len(_normal_views) >= 16:
            _normal_views.clear()
        _normal_views[key] = data
    return Response(data, media_type="image/png", headers={"Cache-Control": "no-store"})


def _eight_bit(path: Path) -> bytes:
    import cv2
    import numpy as np

    image = cv2.imread(str(path), cv2.IMREAD_UNCHANGED)
    if image is None:
        raise HTTPException(status_code=409, detail="The normal map could not be read.")
    if image.dtype == np.uint16:
        image = np.round(image / 257.0).astype(np.uint8)
    ok, png = cv2.imencode(".png", image)
    return png.tobytes()


def _smooth_preview(entry: dict, smooth: float) -> bytes:
    import cv2
    import numpy as np

    from app.depth import adjust, develop, normalise

    if not entry.get("raw") or not Path(entry["raw"]).is_file():
        raise HTTPException(status_code=409, detail="This depth map was made before raw values were kept; make it again to smooth it.")
    unit, _ = normalise.unit(develop.load(entry), bool(entry.get("nearWhite", True)))
    ok, png = cv2.imencode(".png", np.round(adjust.smooth(unit, smooth) * 255.0).astype(np.uint8))
    return png.tobytes()
