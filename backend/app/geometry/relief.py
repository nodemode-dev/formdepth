from dataclasses import dataclass

MAX_VERTICES = 4_000_000
GUESS_35MM = 26.0


@dataclass
class Shape:
    positions: object
    colours: object
    faces: object
    uvs: object = None
    normals: object = None

    @property
    def vertices(self) -> int:
        return int(self.positions.shape[0])


def grid(height: int, width: int, step: int):
    import numpy as np

    rows = np.arange(0, height, step)
    cols = np.arange(0, width, step)
    if rows[-1] != height - 1:
        rows = np.append(rows, height - 1)
    if cols[-1] != width - 1:
        cols = np.append(cols, width - 1)
    return rows, cols


def build(unit, rgb, step: int = 2, scale: float = 0.3, edge: float = 0.08, mesh: bool = True, metres=None, focal_px: float | None = None, within=None, cam: dict | None = None, normal_map=None) -> Shape:
    import numpy as np

    height, width = unit.shape
    if step < 1:
        raise ValueError("step is at least 1.")
    rows, cols = grid(height, width, step)
    if rows.size * cols.size > MAX_VERTICES:
        raise ValueError("That is %d points; take a step of at least %d for this picture." % (rows.size * cols.size, int(np.ceil(np.sqrt(height * width / MAX_VERTICES)))))
    yy, xx = np.meshgrid(rows, cols, indexing="ij")
    if metres is not None:
        z = metres[yy, xx].astype(np.float32)
        if cam is not None:
            px = (xx + 0.5 - cam["cx"] * width) * z / (cam["fx"] * width)
            py = -(yy + 0.5 - cam["cy"] * height) * z / (cam["fy"] * height)
        else:
            focal = focal_px or max(width, height) * GUESS_35MM / 36.0
            px = (xx - (width - 1) / 2.0) * z / focal
            py = -(yy - (height - 1) / 2.0) * z / focal
        positions = np.stack([px, py, -z], axis=-1)
        jump = z / max(float(np.median(z)), 1e-6)
    else:
        aspect = width / height
        px = (xx / (width - 1) - 0.5) * aspect
        py = 0.5 - yy / (height - 1)
        h = unit[yy, xx].astype(np.float32)
        positions = np.stack([px, py, h * scale], axis=-1)
        jump = h
    colours = rgb[yy, xx] if rgb is not None else np.repeat((unit[yy, xx] * 255).astype(np.uint8)[..., None], 3, axis=-1)
    faces = np.zeros((0, 3), dtype=np.uint32)
    if mesh:
        r, c = rows.size, cols.size
        index = np.arange(r * c, dtype=np.uint32).reshape(r, c)
        a, b = index[:-1, :-1], index[:-1, 1:]
        d, e = index[1:, :-1], index[1:, 1:]
        tris = np.concatenate([np.stack([a, d, b], -1).reshape(-1, 3), np.stack([b, d, e], -1).reshape(-1, 3)])
        if edge > 0:
            flat = jump.reshape(-1)
            corners = flat[tris]
            keep = (corners.max(axis=1) - corners.min(axis=1)) <= edge
            tris = tris[keep]
        faces = tris.astype(np.uint32)
    uvs = np.stack([(xx + 0.5) / width, (yy + 0.5) / height], axis=-1).reshape(-1, 2).astype(np.float32)
    turned = None
    if normal_map is not None:
        sampled = np.asarray(normal_map, dtype=np.float32)[yy, xx].reshape(-1, 3)
        turned = np.ascontiguousarray(sampled * np.array([1.0, -1.0, -1.0], dtype=np.float32))
    made = Shape(positions.reshape(-1, 3).astype(np.float32), np.ascontiguousarray(colours.reshape(-1, 3), dtype=np.uint8), faces, uvs, turned)
    return made if within is None else only(made, np.asarray(within)[yy, xx].reshape(-1) > 0.5)


def only(shape: Shape, kept) -> Shape:
    import numpy as np

    if not kept.any():
        raise ValueError("The mask keeps none of the relief's points; choose the other mode or another mask.")
    faces = shape.faces[kept[shape.faces].all(axis=1)] if len(shape.faces) else shape.faces
    index = np.full(kept.shape[0], -1, dtype=np.int64)
    index[kept] = np.arange(int(kept.sum()))
    return Shape(
        shape.positions[kept],
        shape.colours[kept],
        index[faces].astype(np.uint32) if len(faces) else faces,
        None if shape.uvs is None else shape.uvs[kept],
        None if shape.normals is None else shape.normals[kept],
    )
