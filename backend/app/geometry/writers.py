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


def notes(cam: dict | None, extras: dict | None) -> list[str]:
    lines = []
    if cam is not None:
        w, h = cam["width"], cam["height"]
        lines.append("intrinsics fx %.6f fy %.6f cx %.6f cy %.6f width %d height %d" % (cam["fx"] * w, cam["fy"] * h, cam["cx"] * w, cam["cy"] * h, w, h))
        lines.append("fov x %.4f y %.4f degrees, camera from %s" % (cam["fovX"], cam["fovY"], cam.get("source", "")))
    if extras and extras.get("units"):
        lines.append("units %s" % extras["units"])
    return lines


def ply(target: Path, shape: Shape, cam: dict | None = None, extras: dict | None = None) -> Path:
    import numpy as np

    fields = [("p", "<f4", 3)] + ([("n", "<f4", 3)] if shape.normals is not None else []) + ([("t", "<f4", 2)] if shape.uvs is not None else []) + [("c", "u1", 3)]

    def write(out) -> None:
        head = ["ply", "format binary_little_endian 1.0", "comment made by FormDepth"] + ["comment " + line for line in notes(cam, extras)]
        head += ["element vertex %d" % shape.vertices, "property float x", "property float y", "property float z"]
        if shape.normals is not None:
            head += ["property float nx", "property float ny", "property float nz"]
        if shape.uvs is not None:
            head += ["property float s", "property float t"]
        head += ["property uchar red", "property uchar green", "property uchar blue"]
        if len(shape.faces):
            head += ["element face %d" % len(shape.faces), "property list uchar uint vertex_indices"]
        out.write(("\n".join(head + ["end_header"]) + "\n").encode("ascii"))
        record = np.zeros(shape.vertices, dtype=fields)
        record["p"] = shape.positions
        if shape.normals is not None:
            record["n"] = shape.normals
        if shape.uvs is not None:
            record["t"] = np.stack([shape.uvs[:, 0], 1.0 - shape.uvs[:, 1]], axis=1)
        record["c"] = shape.colours
        out.write(record.tobytes())
        if len(shape.faces):
            face = np.zeros(len(shape.faces), dtype=[("n", "u1"), ("i", "<u4", 3)])
            face["n"] = 3
            face["i"] = shape.faces
            out.write(face.tobytes())

    return _put(target, write)


def obj(target: Path, shape: Shape, cam: dict | None = None, extras: dict | None = None) -> Path:
    import numpy as np

    def write(out) -> None:
        out.write(("".join("# %s\n" % line for line in ["made by FormDepth"] + notes(cam, extras))).encode("ascii"))
        rows = np.concatenate([shape.positions, shape.colours.astype(np.float32) / 255.0], axis=1)
        out.write("".join("v %.6f %.6f %.6f %.4f %.4f %.4f\n" % tuple(r) for r in rows).encode("ascii"))
        if shape.uvs is not None:
            out.write("".join("vt %.6f %.6f\n" % (u, 1.0 - v) for u, v in shape.uvs).encode("ascii"))
        if shape.normals is not None:
            out.write("".join("vn %.5f %.5f %.5f\n" % tuple(n) for n in shape.normals).encode("ascii"))
        if len(shape.faces):
            pattern = {(False, False): "%d", (True, False): "%d/%d", (False, True): "%d//%d", (True, True): "%d/%d/%d"}[(shape.uvs is not None, shape.normals is not None)]
            copies = pattern.count("%d")
            line = "f %s %s %s\n" % (pattern, pattern, pattern)
            out.write("".join(line % tuple(i for i in f for _ in range(copies)) for f in (shape.faces + 1)).encode("ascii"))

    return _put(target, write)


def _pad(data: bytes, fill: bytes) -> bytes:
    return data + fill * ((4 - len(data) % 4) % 4)


def glb(target: Path, shape: Shape, texture: bytes | None = None, cam: dict | None = None, extras: dict | None = None) -> Path:
    import math

    import numpy as np

    textured = texture is not None and shape.uvs is not None and len(shape.faces) > 0
    views = [(shape.positions.astype("<f4").tobytes(), 34962)]
    accessors = [{"bufferView": 0, "componentType": 5126, "count": shape.vertices, "type": "VEC3", "min": shape.positions.min(axis=0).tolist(), "max": shape.positions.max(axis=0).tolist()}]
    attributes = {"POSITION": 0}

    def add(name: str, data: bytes, accessor: dict) -> None:
        views.append((data, 34962))
        accessors.append({"bufferView": len(views) - 1, "count": shape.vertices, **accessor})
        attributes[name] = len(accessors) - 1

    if shape.normals is not None:
        add("NORMAL", shape.normals.astype("<f4").tobytes(), {"componentType": 5126, "type": "VEC3"})
    if shape.uvs is not None:
        add("TEXCOORD_0", shape.uvs.astype("<f4").tobytes(), {"componentType": 5126, "type": "VEC2"})
    if not textured:
        add("COLOR_0", np.concatenate([shape.colours, np.full((shape.vertices, 1), 255, np.uint8)], axis=1).tobytes(), {"componentType": 5121, "normalized": True, "type": "VEC4"})
    primitive = {"attributes": attributes, "mode": 4 if len(shape.faces) else 0}
    if len(shape.faces):
        views.append((shape.faces.astype("<u4").tobytes(), 34963))
        accessors.append({"bufferView": len(views) - 1, "componentType": 5125, "count": int(shape.faces.size), "type": "SCALAR"})
        primitive["indices"] = len(accessors) - 1
    blob = b""
    buffer_views = []
    for data, kind in views:
        buffer_views.append({"buffer": 0, "byteOffset": len(blob), "byteLength": len(data), "target": kind})
        blob += _pad(data, b"\0")
    document = {
        "asset": {"version": "2.0", "generator": "FormDepth"},
        "scene": 0,
        "scenes": [{"nodes": [0]}],
        "nodes": [{"mesh": 0, "name": target.stem}],
        "meshes": [{"primitives": [primitive], "name": target.stem}],
        "buffers": [{"byteLength": 0}],
        "bufferViews": buffer_views,
        "accessors": accessors,
    }
    if textured:
        mime = "image/jpeg" if texture[:2] == b"\xff\xd8" else "image/png"
        buffer_views.append({"buffer": 0, "byteOffset": len(blob), "byteLength": len(texture)})
        blob += _pad(texture, b"\0")
        document.update(
            {
                "images": [{"bufferView": len(buffer_views) - 1, "mimeType": mime, "name": target.stem}],
                "samplers": [{"magFilter": 9729, "minFilter": 9987, "wrapS": 33071, "wrapT": 33071}],
                "textures": [{"source": 0, "sampler": 0}],
                "materials": [{"name": target.stem, "pbrMetallicRoughness": {"baseColorTexture": {"index": 0}, "metallicFactor": 0.0, "roughnessFactor": 1.0}}],
            }
        )
        primitive["material"] = 0
    if cam is not None:
        aspect = cam["width"] / cam["height"]
        document["cameras"] = [{"type": "perspective", "name": "FormDepth camera", "perspective": {"yfov": math.radians(cam["fovY"]), "aspectRatio": aspect, "znear": 0.01}}]
        distance = 0.0 if (extras or {}).get("units") == "m" else 0.5 / math.tan(math.radians(cam["fovY"]) / 2.0)
        document["nodes"].append({"camera": 0, "name": "FormDepth camera", "translation": [0.0, 0.0, distance]})
        document["scenes"][0]["nodes"].append(1)
    if extras:
        document["asset"]["extras"] = {"formdepth": extras}
    document["buffers"][0]["byteLength"] = len(blob)
    text = _pad(json.dumps(document, separators=(",", ":")).encode("utf-8"), b" ")
    total = 12 + 8 + len(text) + 8 + len(blob)

    def write(out) -> None:
        out.write(struct.pack("<III", 0x46546C67, 2, total))
        out.write(struct.pack("<II", len(text), 0x4E4F534A))
        out.write(text)
        out.write(struct.pack("<II", len(blob), 0x004E4942))
        out.write(blob)

    return _put(target, write)


def write(fmt: str, target: Path, shape: Shape, texture: bytes | None = None, cam: dict | None = None, extras: dict | None = None) -> Path:
    if fmt not in FORMATS:
        raise ValueError("Geometry is written as %s, not %s." % (", ".join(FORMATS), fmt))
    if fmt == "glb":
        return glb(Path(target), shape, texture, cam, extras)
    return {"ply": ply, "obj": obj}[fmt](Path(target), shape, cam, extras)
