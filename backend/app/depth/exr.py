import struct

MAGIC = 20000630
VERSION = 2
FLOAT = 2


def _attr(name: str, kind: str, value: bytes) -> bytes:
    return name.encode("ascii") + b"\0" + kind.encode("ascii") + b"\0" + struct.pack("<i", len(value)) + value


def encode(values, channel: str = "Y") -> bytes:
    import numpy as np

    plane = np.ascontiguousarray(values, dtype="<f4")
    height, width = plane.shape
    channels = channel.encode("ascii") + b"\0" + struct.pack("<iB3xii", FLOAT, 0, 1, 1) + b"\0"
    box = struct.pack("<iiii", 0, 0, width - 1, height - 1)
    header = b"".join(
        (
            struct.pack("<ii", MAGIC, VERSION),
            _attr("channels", "chlist", channels),
            _attr("compression", "compression", b"\0"),
            _attr("dataWindow", "box2i", box),
            _attr("displayWindow", "box2i", box),
            _attr("lineOrder", "lineOrder", b"\0"),
            _attr("pixelAspectRatio", "float", struct.pack("<f", 1.0)),
            _attr("screenWindowCenter", "v2f", struct.pack("<ff", 0.0, 0.0)),
            _attr("screenWindowWidth", "float", struct.pack("<f", 1.0)),
            b"\0",
        )
    )
    row = width * 4
    block = 8 + row
    first = len(header) + 8 * height
    offsets = struct.pack("<%dQ" % height, *(first + y * block for y in range(height)))
    lines = bytearray()
    for y in range(height):
        lines += struct.pack("<ii", y, row)
        lines += plane[y].tobytes()
    return header + offsets + bytes(lines)
