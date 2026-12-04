import math
import os
import sys
import time
import warnings

from app.depth.result import METRES, DepthResult
from app.models import store
from app.models.catalogue import Model

REPO = "moge_repo"
MIN_TOKENS = 1200
MAX_TOKENS = 3600


def _path() -> None:
    from app.core import config

    base = getattr(sys, "_MEIPASS", None)
    folder = os.path.join(base, "vendor", REPO) if base else str(config.BACKEND_DIR / "vendor" / REPO)
    shims = os.path.join(base, "app", "geometry", "shims") if base else str(config.BACKEND_DIR / "app" / "geometry" / "shims")
    if folder not in sys.path:
        sys.path.insert(0, folder)
    if shims not in sys.path:
        sys.path.append(shims)


def tokens(input_size: int) -> int:
    return int(min(MAX_TOKENS, max(MIN_TOKENS, round((input_size / 14.0) ** 2))))


def camera(intrinsics, width: int, height: int) -> dict:
    fx, fy, cx, cy = (float(intrinsics[0][0]), float(intrinsics[1][1]), float(intrinsics[0][2]), float(intrinsics[1][2]))
    return {
        "fx": round(fx, 6),
        "fy": round(fy, 6),
        "cx": round(cx, 6),
        "cy": round(cy, 6),
        "focalPx": round(fx * width, 3),
        "fovX": round(math.degrees(2 * math.atan(0.5 / fx)), 4),
        "fovY": round(math.degrees(2 * math.atan(0.5 / fy)), 4),
        "width": width,
        "height": height,
        "source": "moge",
    }


class MogeDepth:
    def __init__(self, model: Model) -> None:
        _path()
        import torch

        from app.depth.da3_runner import device_name

        with warnings.catch_warnings():
            warnings.simplefilter("ignore")
            from moge.model.v2 import MoGeModel

        self.device = device_name()
        net = MoGeModel.from_pretrained(str(store.path(model, model.files[0].path)))
        self.net = net.to(self.device).eval()
        self.model = model
        self.torch = torch

    def infer(self, picture, input_size: int) -> DepthResult:
        import numpy as np

        started = time.monotonic()
        width, height = picture.size
        image = self.torch.tensor(picture.rgb, dtype=self.torch.float32, device=self.device).permute(2, 0, 1) / 255.0
        fov_x = None
        if picture.focal_px:
            fov_x = math.degrees(2 * math.atan(width / 2.0 / picture.focal_px))
        with self.torch.inference_mode(), warnings.catch_warnings():
            warnings.simplefilter("ignore")
            out = self.net.infer(image, num_tokens=tokens(input_size), fov_x=fov_x, use_fp16=self.device == "cuda")
        depth = out["depth"].float().cpu().numpy()
        valid = np.isfinite(depth) & (depth > 0)
        if not valid.any():
            return DepthResult(depth, METRES, self.model.id, input_size, time.monotonic() - started)
        far = float(depth[valid].max())
        depth = np.where(valid, depth, far).astype(np.float32)
        normals = out["normal"].float().cpu().numpy() if "normal" in out else None
        if normals is not None:
            normals[~valid] = (0.0, 0.0, -1.0)
        extra = {
            "device": self.device,
            "tokens": tokens(input_size),
            "camera": camera(out["intrinsics"].float().cpu().numpy(), width, height),
            "focalGuessed": fov_x is None,
            "valid": round(float(valid.mean()), 6),
        }
        made = DepthResult(depth, METRES, self.model.id, input_size, time.monotonic() - started, extra)
        made.normals = normals
        return made
