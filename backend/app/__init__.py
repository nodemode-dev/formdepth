import os

__version__ = "0.11.2"

os.environ.setdefault("PYTORCH_MPS_HIGH_WATERMARK_RATIO", "1.0")
