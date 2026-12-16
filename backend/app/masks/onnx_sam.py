import time

from app.core import config
from app.depth import window_infer
from app.models import store
from app.models.catalogue import Model

SIDE = 1024
MEAN = (0.485, 0.456, 0.406)
STD = (0.229, 0.224, 0.225)
SKIPPED = ("CoreMLExecutionProvider",)


class OnnxSam:
    def __init__(self, model: Model) -> None:
        self.model = model
        if config.is_android():
            self.encoder = window_infer.Session(model, "onnx/vision_encoder.onnx")
            self.decoder = window_infer.Session(model, "onnx/prompt_encoder_mask_decoder.onnx")
            self.device = "onnxruntime-web"
            return
        import onnxruntime

        options = onnxruntime.SessionOptions()
        options.log_severity_level = 3
        options.enable_cpu_mem_arena = False
        wanted = [p for p in ("CUDAExecutionProvider", "DmlExecutionProvider") if p in onnxruntime.get_available_providers()]
        chosen = wanted + ["CPUExecutionProvider"]
        self.encoder = onnxruntime.InferenceSession(str(store.path(model, "onnx/vision_encoder.onnx")), options, providers=chosen)
        self.decoder = onnxruntime.InferenceSession(str(store.path(model, "onnx/prompt_encoder_mask_decoder.onnx")), options, providers=chosen)
        self.model = model
        self.device = self.encoder.get_providers()[0]

    def encode(self, rgb) -> dict:
        import cv2
        import numpy as np

        started = time.monotonic()
        height, width = rgb.shape[:2]
        scaled = cv2.resize(rgb, (SIDE, SIDE), interpolation=cv2.INTER_LINEAR).astype(np.float32) / 255.0
        scaled = (scaled - np.array(MEAN, np.float32)) / np.array(STD, np.float32)
        outs = self.encoder.run(None, {"pixel_values": scaled.transpose(2, 0, 1)[None].astype(np.float32)})
        return {"embeddings": {"image_embeddings.%d" % i: outs[i] for i in range(3)}, "size": (width, height), "seconds": time.monotonic() - started}

    def decode(self, encoded: dict, points, box=None):
        import cv2
        import numpy as np

        width, height = encoded["size"]
        sx, sy = SIDE / float(width), SIDE / float(height)
        coords = [[float(x) * sx, float(y) * sy] for x, y, _ in points] or [[0.0, 0.0]]
        labels = [1 if keep else 0 for _, _, keep in points] or [-1]
        boxes = np.array([[[box[0] * sx, box[1] * sy, box[2] * sx, box[3] * sy]]], np.float32) if box is not None else np.zeros((1, 0, 4), np.float32)
        feeds = {"input_points": np.array([[coords]], np.float32), "input_labels": np.array([[labels]], np.int64), "input_boxes": boxes, **encoded["embeddings"]}
        scores, masks, _ = self.decoder.run(None, feeds)
        best = int(np.argmax(scores[0, 0]))
        logits = cv2.resize(masks[0, 0, best].astype(np.float32), (width, height), interpolation=cv2.INTER_LINEAR)
        return logits > 0, float(scores[0, 0, best])
