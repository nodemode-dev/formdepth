from pathlib import Path

from fastapi import APIRouter, HTTPException
from fastapi.concurrency import run_in_threadpool
from fastapi.responses import FileResponse, Response
from pydantic import BaseModel

from app.project.store import ProjectError, project

router = APIRouter(tags=["masks"])


class Prompt(BaseModel):
    points: list = []
    box: list | None = None
    frame: int = -1
    model: str = ""


class Ready(BaseModel):
    frame: int = -1
    model: str = ""


def _refused(exc: Exception) -> HTTPException:
    return HTTPException(status_code=422, detail=str(exc))


@router.post("/project/items/{item}/segment/prepare")
async def prepare(item: str, body: Ready) -> dict:
    from app.masks import segment

    try:
        made = await run_in_threadpool(segment.encode, item, body.frame, body.model)
    except (segment.MaskError, ProjectError, ValueError) as exc:
        raise _refused(exc)
    return {"model": made["key"].split(":")[0], "size": list(made["size"]), "seconds": round(made["seconds"], 3)}


@router.post("/project/items/{item}/segment")
async def segment_preview(item: str, body: Prompt) -> Response:
    from app.masks import segment

    try:
        mask, score, seconds = await run_in_threadpool(segment.select, item, body.points, body.box, body.frame, body.model)
        data = await run_in_threadpool(segment.png, (mask * 255).astype("uint8"))
    except (segment.MaskError, ProjectError, ValueError) as exc:
        raise _refused(exc)
    return Response(data, media_type="image/png", headers={"Cache-Control": "no-store", "X-Mask-Score": "%.4f" % score, "X-Mask-Seconds": "%.3f" % seconds})


@router.get("/project/items/{item}/masks/{mask}/frames/{index}")
def mask_frame(item: str, mask: str, index: int) -> FileResponse:
    from app.masks import apply as masking

    try:
        path = masking.alpha_path(project().mask(item, mask), index)
    except (ProjectError, masking.CutError) as exc:
        raise HTTPException(status_code=404, detail=str(exc))
    if project().item_dir(item) not in path.parents or not path.is_file():
        raise HTTPException(status_code=404, detail="Frame %d of that mask is not in the project." % index)
    return FileResponse(path, media_type="image/png", headers={"Cache-Control": "no-store"})


@router.get("/project/items/{item}/masks/{mask}/{which}")
def mask_file(item: str, mask: str, which: str) -> FileResponse:
    if which not in ("mask", "alpha"):
        raise HTTPException(status_code=404, detail="A mask has its mask and its alpha.")
    try:
        record = project().mask(item, mask)
    except ProjectError as exc:
        raise HTTPException(status_code=404, detail=str(exc))
    path = Path(record["files"][which])
    if project().item_dir(item) not in path.parents or not path.is_file():
        raise HTTPException(status_code=404, detail="That mask's file is not in the project.")
    return FileResponse(path, media_type="image/png", headers={"Cache-Control": "no-store"})
