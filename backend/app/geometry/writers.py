import json
import os
import struct
from pathlib import Path

from app.geometry.relief import Shape

FORMATS = ("ply", "obj", "glb")


def _put(target: Path, write) -> Path:
    target.parent.mkdir(parents=True, exist_ok=True)
    temp = target.with_name(target.name + ".part")
    with open(temp, "wb") as out:
        write(out)
    os.replace(temp, target)
    return target


def ply(target: Path, shape: Shape) -> Path:
    import numpy as np

    def write(out) -> None:
        head = ["ply", "format binary_little_endian 1.0", "comment made by FormDepth", "element vertex %d" % shape.vertices, "property float x", "property float y", "property float z", "property uchar red", "property uchar green", "property uchar blue"]
        if len(shape.faces):
            head += ["element face %d" % len(shape.faces), "property list uchar uint vertex_indices"]
        out.write(("\n".join(head + ["end_header"]) + "\n").encode("ascii"))
        record = np.zeros(shape.vertices, dtype=[("p", "<f4", 3), ("c", "u1", 3)])
        record["p"] = shape.positions
        record["c"] = shape.colours
        out.write(record.tobytes())
        if len(shape.faces):
            face = np.zeros(len(shape.faces), dtype=[("n", "u1"), ("i", "<u4", 3)])
            face["n"] = 3
            face["i"] = shape.faces
            out.write(face.tobytes())

    return _put(target, write)


def obj(target: Path, shape: Shape) -> Path:
    import numpy as np

    def write(out) -> None:
        out.write(b"# made by FormDepth\n")
        rows = np.concatenate([shape.positions, shape.colours.astype(np.float32) / 255.0], axis=1)
        out.write("".join("v %.6f %.6f %.6f %.4f %.4f %.4f\n" % tuple(r) for r in rows).encode("ascii"))
        if len(shape.faces):
            out.write("".join("f %d %d %d\n" % tuple(f) for f in (shape.faces + 1)).encode("ascii"))

    return _put(target, write)


def _pad(data: bytes, fill: bytes) -> bytes:
    return data + fill * ((4 - len(data) % 4) % 4)


def glb(target: Path, shape: Shape) -> Path:
    import numpy as np

    positions = shape.positions.astype("<f4").tobytes()
    colours = np.concatenate([shape.colours, np.full((shape.vertices, 1), 255, np.uint8)], axis=1).tobytes()
    indices = shape.faces.astype("<u4").tobytes()
    views = [(positions, 34962), (colours, 34962)] + ([(indices, 34963)] if len(shape.faces) else [])
    blob = b""
    buffer_views = []
    for data, kind in views:
        buffer_views.append({"buffer": 0, "byteOffset": len(blob), "byteLength": len(data), "target": kind})
        blob += _pad(data, b"\0")
    low = shape.positions.min(axis=0).tolist()
    high = shape.positions.max(axis=0).tolist()
    accessors = [
        {"bufferView": 0, "componentType": 5126, "count": shape.vertices, "type": "VEC3", "min": low, "max": high},
        {"bufferView": 1, "componentType": 5121, "normalized": True, "count": shape.vertices, "type": "VEC4"},
    ]
    primitive = {"attributes": {"POSITION": 0, "COLOR_0": 1}, "mode": 4 if len(shape.faces) else 0}
    if len(shape.faces):
        accessors.append({"bufferView": 2, "componentType": 5125, "count": int(shape.faces.size), "type": "SCALAR"})
        primitive["indices"] = 2
    document = {
        "asset": {"version": "2.0", "generator": "FormDepth"},
        "scene": 0,
        "scenes": [{"nodes": [0]}],
        "nodes": [{"mesh": 0, "name": target.stem}],
        "meshes": [{"primitives": [primitive], "name": target.stem}],
        "buffers": [{"byteLength": len(blob)}],
        "bufferViews": buffer_views,
        "accessors": accessors,
    }
    text = _pad(json.dumps(document, separators=(",", ":")).encode("utf-8"), b" ")
    total = 12 + 8 + len(text) + 8 + len(blob)

    def write(out) -> None:
        out.write(struct.pack("<III", 0x46546C67, 2, total))
        out.write(struct.pack("<II", len(text), 0x4E4F534A))
        out.write(text)
        out.write(struct.pack("<II", len(blob), 0x004E4942))
        out.write(blob)

    return _put(target, write)


def write(fmt: str, target: Path, shape: Shape) -> Path:
    if fmt not in FORMATS:
        raise ValueError("Geometry is written as %s, not %s." % (", ".join(FORMATS), fmt))
    return {"ply": ply, "obj": obj, "glb": glb}[fmt](Path(target), shape)
