import importlib.util
import os
import sys
import threading

from app.core import config

RUNNERS = {"onnx": "onnx", "v2": "torch", "da3": "torch", "vda": "torch", "moge": "torch", "sam-onnx": "onnx", "sam-torch": "torch"}
SAM_TORCH = ("hydra", "iopath")
GEOMETRY = ("scipy",)
INSTALL = "./formdepth install-ml" if not sys.platform.startswith("win") else "formdepth.bat install-ml"
_lock = threading.Lock()
_seen: dict = {}


def frozen() -> bool:
    return bool(getattr(sys, "frozen", False))


def python_wanted() -> str:
    return "%d.%d" % sys.version_info[:2]


def folder():
    return config.data_dir() / "runtime" / ("py" + python_wanted().replace(".", ""))


def site_packages(base=None):
    base = base or folder()
    if sys.platform.startswith("win"):
        return base / "Lib" / "site-packages"
    return base / "lib" / ("python" + python_wanted()) / "site-packages"


def extend() -> bool:
    if not frozen():
        return False
    try:
        found = site_packages()
    except OSError:
        return False
    if not found.is_dir():
        return False
    entry = str(found)
    if entry not in sys.path:
        sys.path.append(entry)
        importlib.invalidate_caches()
    return True


def vendor_path() -> None:
    extend()
    base = getattr(sys, "_MEIPASS", None)
    folder = os.path.join(base, "vendor") if base else str(config.BACKEND_DIR / "vendor")
    if folder not in sys.path:
        sys.path.insert(0, folder)


def _has(name: str) -> bool:
    try:
        return importlib.util.find_spec(name) is not None
    except (ImportError, ValueError):
        return False


def _version(name: str) -> str:
    try:
        module = importlib.import_module(name)
    except Exception:
        return ""
    return str(getattr(module, "__version__", "") or "")


def _torch() -> dict:
    from app.depth import torch_install

    if torch_install.running():
        return {"present": False, "installing": True}
    if not _has("torch"):
        return {"present": False}
    try:
        import torch
    except Exception as exc:
        return {"present": False, "error": str(exc)}
    device = "cpu"
    if torch.cuda.is_available():
        device = "cuda"
    elif getattr(torch.backends, "mps", None) is not None and torch.backends.mps.is_available():
        device = "mps"
    out = {"present": True, "version": torch.__version__, "device": device}
    if device == "cuda":
        out["gpu"] = torch.cuda.get_device_name(0)
    return out


def _onnx() -> dict:
    if config.is_android():
        return {"present": True, "version": "onnxruntime-web", "providers": ["WebGPU or WebAssembly, in the window"]}
    if not _has("onnxruntime"):
        return {"present": False}
    try:
        import onnxruntime
    except Exception as exc:
        return {"present": False, "error": str(exc)}
    return {"present": True, "version": onnxruntime.__version__, "providers": onnxruntime.get_available_providers()}


def report(fresh: bool = False) -> dict:
    with _lock:
        if fresh or not _seen:
            extend()
            _seen.clear()
            _seen.update(
                {
                    "onnx": _onnx(),
                    "torch": _torch(),
                    "imaging": {name: _has(name) for name in ("numpy", "PIL", "cv2", "matplotlib")},
                    "video_masks": {name: _has(name) for name in SAM_TORCH},
                    "geometry": {name: _has(name) for name in GEOMETRY},
                    "install": INSTALL if not frozen() else "",
                    "how": how(True),
                    "frozen": frozen(),
                    "python": python_wanted(),
                }
            )
        return dict(_seen)


WINDOW_RUNNERS = ("onnx", "sam-onnx")


def available(runner: str = "") -> bool:
    return not config.is_android() or runner in WINDOW_RUNNERS


ANDROID = ("not_on_android: on Android FormDepth runs only its ONNX models, Depth Anything V2 Small for depth and SAM 2.1 for "
           "picture masks, in the window with WebGPU or WebAssembly. This one needs PyTorch, which has no Android build; use "
           "FormDepth on a computer for it.")


def ready(runner: str) -> bool:
    if not available(runner):
        return False
    seen = report()
    if not all(seen["imaging"][n] for n in ("numpy", "PIL", "cv2")):
        return False
    if runner == "sam-torch" and not all(seen["video_masks"].values()):
        return False
    if runner == "moge" and not all(seen["geometry"].values()):
        return False
    return bool(seen[RUNNERS[runner]]["present"])


def how(torch: bool) -> str:
    if not available():
        return "Use FormDepth on a computer for it."
    if not frozen():
        return "Run %s%s, then restart FormDepth." % (INSTALL, " --torch" if torch else "")
    if torch:
        return "Install it from the Models page (Model runtime, Install PyTorch), or with the runtime.install command; FormDepth uses it as soon as it is in, with no restart."
    return "This copy of FormDepth was built without its model runtime, which every release carries; install FormDepth again from its release."


def missing(runner: str) -> str:
    if not available(runner):
        return ANDROID
    if RUNNERS[runner] == "onnx":
        return "runtime_missing: this model needs ONNX Runtime and the imaging packages, which are not installed in FormDepth's engine. " + how(False)
    if runner == "sam-torch":
        return "runtime_missing: video masks need PyTorch, Hydra and iopath, which are not all installed in FormDepth's engine. " + how(True)
    if runner == "moge":
        return "runtime_missing: MoGe-2 needs PyTorch and SciPy, which are not both installed in FormDepth's engine. " + how(True)
    return "runtime_missing: this model needs PyTorch and the imaging packages, which are not installed in FormDepth's engine. " + how(True)
