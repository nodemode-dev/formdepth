"""ONNX sessions run by the window, for FormDepth for Android, where ONNX Runtime has no Python build.

Session has the part of onnxruntime.InferenceSession the runners use (get_inputs, get_providers, run). A run is a call:
the engine announces it as a live `infer` event, the window claims it, reads each input from the engine, runs the
model file the engine keeps (fetched the same way as on the desktop) with onnxruntime-web, and posts the outputs back.
Everything around the run, the pictures, the save path and the project, stays in the engine.
"""
import secrets
import threading
from dataclasses import dataclass, field

from app.doc import events

CLAIM_WAIT = 20.0
RUN_WAIT = 1800.0
DTYPES = {"float32": "float32", "int64": "int64", "int32": "int32", "uint8": "uint8", "bool": "bool"}
_lock = threading.Lock()
_calls: dict = {}


class InferError(RuntimeError):
    pass


@dataclass
class Call:
    id: str
    model: str
    file: str
    names: list
    feeds: list
    data: list
    claimed: threading.Event = field(default_factory=threading.Event)
    done: threading.Event = field(default_factory=threading.Event)
    outputs: list = field(default_factory=list)
    provider: str = ""
    error: str = ""


@dataclass
class _Input:
    name: str


def find(call_id: str) -> Call | None:
    with _lock:
        return _calls.get(call_id)


def describe(call: Call) -> dict:
    return {"id": call.id, "model": call.model, "file": call.file, "data": call.data,
            "inputs": [{"name": n, "dtype": str(f.dtype), "dims": list(f.shape)} for n, f in zip(call.names, call.feeds)]}


def claim(call_id: str) -> dict | None:
    call = find(call_id)
    if call is None or call.claimed.is_set():
        return None
    call.claimed.set()
    return describe(call)


def answer(call_id: str, outputs: list, provider: str) -> bool:
    call = find(call_id)
    if call is None or call.done.is_set():
        return False
    call.outputs, call.provider = outputs, provider
    call.done.set()
    return True


def fail(call_id: str, message: str) -> bool:
    call = find(call_id)
    if call is None or call.done.is_set():
        return False
    call.error = message[:600] or "the window could not run the model"
    call.done.set()
    return True


class Session:
    def __init__(self, model, rel: str) -> None:
        self.model_id = model.id
        self.file = rel
        self.data = [f.path for f in model.files if f.path == rel + "_data"]
        self.provider = "onnxruntime-web"

    def get_inputs(self) -> list:
        return [_Input("")]

    def get_providers(self) -> list:
        return [self.provider]

    def run(self, _names, feeds: dict) -> list:
        import numpy as np

        names = list(feeds)
        arrays = [np.ascontiguousarray(feeds[n]) for n in names]
        for a in arrays:
            if str(a.dtype) not in DTYPES:
                raise InferError("the window runs float32, int64, int32, uint8 and bool inputs, not %s" % a.dtype)
        call = Call("i" + secrets.token_hex(8), self.model_id, self.file, names, arrays, self.data)
        with _lock:
            _calls[call.id] = call
        try:
            events.publish({"type": "infer", "id": call.id, "model": call.model, "file": call.file})
            if not call.claimed.wait(CLAIM_WAIT):
                raise InferError("not_on_android: on Android FormDepth runs its models in its window, and no FormDepth window "
                                 "answered. Open FormDepth on this device, keep it in front, and try again.")
            if not call.done.wait(RUN_WAIT):
                raise InferError("the window did not finish the model in %d minutes" % int(RUN_WAIT / 60))
            if call.error:
                raise InferError("the window could not run %s: %s" % (self.model_id, call.error))
            self.provider = "onnxruntime-web, %s" % (call.provider or "wasm")
            return call.outputs
        finally:
            with _lock:
                _calls.pop(call.id, None)


def decode(body: bytes, meta: list):
    import numpy as np

    outputs, at = [], 0
    for m in meta:
        kind = DTYPES.get(str(m.get("dtype")))
        dims = [int(d) for d in m.get("dims") or []]
        if kind is None or any(d < 0 for d in dims):
            raise InferError("an output the window sent has an unknown type or shape")
        count = int(np.prod(dims)) if dims else 1
        size = count * np.dtype(kind).itemsize
        if at + size > len(body):
            raise InferError("the window sent fewer bytes than its outputs need")
        outputs.append(np.frombuffer(body, dtype=kind, count=count, offset=at).reshape(dims).copy())
        at += size
    if at != len(body):
        raise InferError("the window sent more bytes than its outputs need")
    return outputs
