import os
import sys
import threading

from app.models import store
from app.models.catalogue import Model

REPO = "video_depth_anything_repo"
_lock = threading.Lock()
_loaded: dict = {"id": None, "net": None, "device": "cpu"}


def _path() -> None:
    from app.core import config

    base = getattr(sys, "_MEIPASS", None)
    folder = os.path.join(base, "vendor", REPO) if base else str(config.BACKEND_DIR / "vendor" / REPO)
    shims = os.path.join(os.path.dirname(os.path.abspath(__file__)), "shims")
    for path in (shims, folder):
        if path not in sys.path:
            sys.path.insert(0, path)


def _net(model: Model):
    import torch

    from app.depth import runtime

    if _loaded["id"] == model.id:
        return _loaded["net"], _loaded["device"]
    _path()
    from video_depth_anything.video_depth import VideoDepthAnything

    device = runtime.report()["torch"].get("device", "cpu")
    net = VideoDepthAnything(encoder=model.extra["encoder"], features=model.extra["features"], out_channels=list(model.extra["outChannels"]))
    state = torch.load(str(store.path(model, model.files[0].path)), map_location="cpu", weights_only=True)
    net.load_state_dict(state, strict=True)
    net = net.to(device).eval()
    _loaded.update({"id": model.id, "net": net, "device": device})
    return net, device


def infer(model: Model, paths, input_size: int, fps: float):
    import cv2
    import numpy as np

    with _lock:
        net, device = _net(model)
        frames = np.stack([cv2.cvtColor(cv2.imread(str(p)), cv2.COLOR_BGR2RGB) for p in paths])
        depths, _ = net.infer_video_depth(frames, fps, input_size=input_size, device=device, fp32=device == "cpu")
        return [np.asarray(d, dtype=np.float32) for d in depths]
