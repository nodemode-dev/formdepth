import json
import os
import time
import warnings

from app.depth import runtime
from app.depth.result import DEPTH, METRES, DepthResult
from app.models import store
from app.models.catalogue import Model

PREFIX = "model."
GUESS_35MM = 26.0
METRIC_SCALE = 300.0


def device_name() -> str:
    import torch

    if torch.cuda.is_available():
        return "cuda"
    if getattr(torch.backends, "mps", None) is not None and torch.backends.mps.is_available():
        return "mps"
    return "cpu"


class Da3Depth:
    def __init__(self, model: Model) -> None:
        os.environ.setdefault("DA3_LOG_LEVEL", "ERROR")
        runtime.vendor_path()
        import torch

        with warnings.catch_warnings():
            warnings.simplefilter("ignore")
            from depth_anything_3.cfg import create_object, resolve_inheritance, resolve_recursive
        from omegaconf import OmegaConf
        from safetensors.torch import load_file

        config_file = next(f for f in model.files if f.path == "config.json")
        weights_file = next(f for f in model.files if f.path.endswith(".safetensors"))
        raw = json.loads(store.path(model, config_file.path).read_text(encoding="utf-8"))["config"]
        config = resolve_recursive(OmegaConf.create(raw), resolve_inheritance)
        with warnings.catch_warnings():
            warnings.simplefilter("ignore")
            net = create_object(config)
        state = load_file(str(store.path(model, weights_file.path)))
        trimmed = {k[len(PREFIX):]: v for k, v in state.items() if k.startswith(PREFIX)}
        result = net.load_state_dict(trimmed, strict=False)
        unused = [k for k in result.missing_keys if "_aux" not in k]
        if unused or result.unexpected_keys:
            raise ValueError("%s's weights do not fit its network (%d missing, %d unexpected)." % (model.title, len(unused), len(result.unexpected_keys)))
        self.device = device_name()
        self.net = net.to(self.device).eval()
        self.model = model
        self.torch = torch

    def infer(self, picture, input_size: int) -> DepthResult:
        import cv2
        import numpy as np
        from depth_anything_3.utils.io.input_processor import InputProcessor
        from depth_anything_3.utils.io.output_processor import OutputProcessor

        started = time.monotonic()
        width, height = picture.size
        images, _, _ = InputProcessor()([picture.rgb], None, None, input_size, "upper_bound_resize")
        batch = images[None].float().to(self.device)
        with self.torch.inference_mode():
            raw = self.net(batch, None, None, [], False, False, "saddle_balanced")
        prediction = OutputProcessor()(raw)
        plane = np.asarray(prediction.depth[0], dtype=np.float32)
        net_h, net_w = plane.shape
        full = cv2.resize(plane, (width, height), interpolation=cv2.INTER_LINEAR)
        extra = {"device": self.device, "net": [net_w, net_h]}
        kind = DEPTH
        if self.model.metric and not bool(getattr(prediction, "is_metric", 0)):
            guessed = picture.focal_px is None
            focal = picture.focal_px if not guessed else max(width, height) * GUESS_35MM / 36.0
            full = full * (focal * net_w / width) / METRIC_SCALE
            extra.update({"focalPx": round(focal, 2), "focalGuessed": guessed})
            kind = METRES
        elif self.model.metric:
            kind = METRES
        return DepthResult(full, kind, self.model.id, input_size, time.monotonic() - started, extra)
