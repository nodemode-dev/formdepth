import json

from fastapi import APIRouter, Body, HTTPException, Request
from fastapi.responses import FileResponse, Response

from app.core import config
from app.depth import window_infer
from app.models import catalogue, store

router = APIRouter(tags=["infer"])
MAX_OUTPUT = 512 * 1024 * 1024


def _android() -> None:
    if not config.is_android():
        raise HTTPException(status_code=404, detail="The window runs models only in FormDepth for Android.")


@router.get("/models/{model_id}/file")
def model_file(model_id: str, path: str):
    _android()
    model = catalogue.find(model_id)
    if model is None or path not in {f.path for f in model.files} or not store.installed(model):
        raise HTTPException(status_code=404, detail="model_not_installed: download %s from the Models page first." % model_id)
    return FileResponse(store.path(model, path), media_type="application/octet-stream", headers={"Cache-Control": "no-store"})


@router.post("/infer/{call_id}/claim")
def claim(call_id: str) -> dict:
    _android()
    made = window_infer.claim(call_id)
    if made is None:
        raise HTTPException(status_code=409, detail="This run is gone or another window has it.")
    return made


@router.get("/infer/{call_id}/input/{index}")
def feed(call_id: str, index: int):
    _android()
    call = window_infer.find(call_id)
    if call is None or not call.claimed.is_set() or not 0 <= index < len(call.feeds):
        raise HTTPException(status_code=404, detail="No such input.")
    return Response(call.feeds[index].tobytes(), media_type="application/octet-stream", headers={"Cache-Control": "no-store"})


@router.post("/infer/{call_id}/result")
async def result(call_id: str, request: Request) -> dict:
    _android()
    try:
        meta = json.loads(request.headers.get("x-formdepth-outputs") or "[]")
    except ValueError:
        meta = None
    if not isinstance(meta, list) or not meta:
        raise HTTPException(status_code=422, detail="Name the outputs in X-FormDepth-Outputs.")
    body = await request.body()
    if len(body) > MAX_OUTPUT:
        raise HTTPException(status_code=413, detail="The outputs are larger than FormDepth takes.")
    try:
        outputs = window_infer.decode(body, meta)
    except window_infer.InferError as exc:
        window_infer.fail(call_id, str(exc))
        raise HTTPException(status_code=422, detail=str(exc)) from None
    provider = (request.headers.get("x-formdepth-provider") or "wasm")[:20]
    if not window_infer.answer(call_id, outputs, provider):
        raise HTTPException(status_code=409, detail="This run is gone.")
    return {"ok": True}


@router.post("/infer/{call_id}/error")
def error(call_id: str, body: dict = Body(...)) -> dict:
    _android()
    window_infer.fail(call_id, str(body.get("message") or ""))
    return {"ok": True}
