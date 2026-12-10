from app.cmd.registry import CommandError, Param, command
from app.depth import torch_install


@command(
    "runtime.install",
    "Install PyTorch",
    "Install PyTorch and the packages its models need (V2 Base and Large, Depth Anything 3, Video Depth Anything, MoGe-2, SAM 2.1 video), about 1 GB on CPU and more with CUDA. In an installed FormDepth they go in a runtime folder in its data, made from a Python of the engine's version, which must be on the computer; in a checkout, in backend/venv. Runs in the background; runtime events report each step, and the models can be used as soon as it ends, with no restart.",
    params=(Param("build", "string", "default lets pip choose PyTorch's build (CUDA on Linux and Windows, Metal on macOS); cpu takes PyTorch's smaller CPU-only build. Default default.", False, 10),),
    asks=True,
    idempotent=True,
    open_world=True,
)
def install(doc, build: str = "default") -> dict:
    try:
        return torch_install.start(build or "default")
    except ValueError as exc:
        raise CommandError(str(exc))


@command(
    "runtime.cancel",
    "Cancel PyTorch Install",
    "Stop the PyTorch install. Packages pip had finished stay in place, and the next install goes on from them.",
)
def cancel(doc) -> dict:
    return torch_install.cancel()
