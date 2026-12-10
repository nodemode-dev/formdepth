import os

__version__ = "0.8.3"

os.environ.setdefault("PYTORCH_MPS_HIGH_WATERMARK_RATIO", "1.0")
