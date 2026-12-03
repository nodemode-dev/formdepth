import logging
import time

from app.depth import runtime
from app.depth.result import DISPARITY, DepthResult
from app.models import store
from app.models.catalogue import Model

SHAPES = {
    "vits": (64, [48, 96, 192, 384]),
    "vitb": (128, [96, 192, 384, 768]),
    "vitl": (256, [256, 512, 1024, 1024]),
}


class V2Depth:
    def __init__(self, model: Model) -> None:
        runtime.vendor_path()
        logging.getLogger("dinov2").setLevel(logging.ERROR)
        import torch
        from depth_anything_v2.dpt import DepthAnythingV2

        from app.depth.da3_runner import device_name

        encoder = model.extra["encoder"]
        features, channels = SHAPES[encoder]
        net = DepthAnythingV2(encoder=encoder, features=features, out_channels=channels)
        state = torch.load(str(store.path(model, model.files[0].path)), map_location="cpu", weights_only=True)
        net.load_state_dict(state)
        self.device = device_name()
        self.net = net.to(self.device).eval()
        self.model = model
        self.torch = torch

    def infer(self, picture, input_size: int) -> DepthResult:
        import cv2
        import numpy as np

        started = time.monotonic()
        bgr = cv2.cvtColor(picture.rgb, cv2.COLOR_RGB2BGR)
        with self.torch.inference_mode():
            plane = self.net.infer_image(bgr, input_size)
        values = np.asarray(plane, dtype=np.float32)
        return DepthResult(values, DISPARITY, self.model.id, input_size, time.monotonic() - started, {"device": self.device})
