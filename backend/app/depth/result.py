from dataclasses import dataclass, field

DISPARITY = "disparity"
DEPTH = "depth"
METRES = "metres"


@dataclass
class DepthResult:
    values: object
    kind: str
    model: str
    input_size: int
    seconds: float = 0.0
    extra: dict = field(default_factory=dict)
    normals: object = None

    @property
    def size(self) -> tuple[int, int]:
        return self.values.shape[1], self.values.shape[0]


def lower_bound(width: int, height: int, side: int, multiple: int = 14) -> tuple[int, int]:
    scale = side / min(width, height)

    def snap(value: float) -> int:
        out = int(round(value / multiple) * multiple)
        return max(out, multiple)

    return snap(width * scale), snap(height * scale)
