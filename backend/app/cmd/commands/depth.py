from app.cmd.registry import Param, command
from app.depth import runtime


@command(
    "depth.runtime",
    "Show Model Runtime",
    "Say which model runtimes the engine has: ONNX Runtime and its providers, PyTorch and its device (cuda, mps or cpu), and the imaging packages. Models whose runtime is missing are refused with runtime_missing.",
    params=(Param("fresh", "boolean", "Look again instead of using what was found at the first ask.", False),),
    read_only=True,
)
def show_runtime(doc, fresh: bool = False) -> dict:
    return runtime.report(fresh)
