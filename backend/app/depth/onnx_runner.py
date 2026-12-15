import time

from app.core import config
from app.depth import window_infer
from app.depth.result import DISPARITY, DepthResult, lower_bound
from app.models import store
from app.models.catalogue import Model

MEAN = (0.485, 0.456, 0.406)
STD = (0.229, 0.224, 0.225)


class OnnxDepth:
    def __init__(self, model: Model) -> None:
        self.model = model
        if config.is_android():
            self.session = window_infer.Session(model, model.files[0].path)
            self.input = ""
            self.device = "onnxruntime-web"
            return
        import onnxruntime

        weights = store.path(model, model.files[0].path)
        options = onnxruntime.SessionOptions()
        options.log_severity_level = 3
        wanted = [p for p in ("CUDAExecutionProvider", "CoreMLExecutionProvider", "DmlExecutionProvider") if p in onnxruntime.get_available_providers()]
        self.session = onnxruntime.InferenceSession(str(weights), options, providers=wanted + ["CPUExecutionProvider"])
        self.input = self.session.get_inputs()[0].name
        self.model = model
        self.device = self.session.get_providers()[0]

    def infer(self, picture, input_size: int) -> DepthResult:
        import cv2
        import numpy as np

        started = time.monotonic()
        width, height = picture.size
        net_w, net_h = lower_bound(width, height, input_size)
        scaled = cv2.resize(picture.rgb, (net_w, net_h), interpolation=cv2.INTER_CUBIC).astype(np.float32) / 255.0
        scaled = (scaled - np.array(MEAN, np.float32)) / np.array(STD, np.float32)
        batch = scaled.transpose(2, 0, 1)[None].astype(np.float32)
        out = self.session.run(None, {self.input: batch})[0]
        plane = np.asarray(out, dtype=np.float32).reshape(out.shape[-2], out.shape[-1])
        full = cv2.resize(plane, (width, height), interpolation=cv2.INTER_LINEAR)
        device = self.session.get_providers()[0] if config.is_android() else self.device
        return DepthResult(full, DISPARITY, self.model.id, input_size, time.monotonic() - started, {"device": device, "net": [net_w, net_h]})
