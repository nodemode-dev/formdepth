from app.geometry.relief import Shape

MIN_TRIANGLES = 100
ROUNDS = 14


def _cluster(shape: Shape, cells: int):
    import numpy as np

    low = shape.positions.min(axis=0)
    span = np.maximum(shape.positions.max(axis=0) - low, 1e-9)
    size = float(span.max()) / cells
    keys = np.floor((shape.positions - low) / size).astype(np.int64)
    keys = np.minimum(keys, np.ceil(span / size).astype(np.int64))
    flat = (keys[:, 0] * (cells + 2) + keys[:, 1]) * (cells + 2) + keys[:, 2]
    _, owner = np.unique(flat, return_inverse=True)
    faces = owner[shape.faces.astype(np.int64)]
    whole = (faces[:, 0] != faces[:, 1]) & (faces[:, 1] != faces[:, 2]) & (faces[:, 0] != faces[:, 2])
    faces = faces[whole]
    if len(faces):
        first = np.unique(np.sort(faces, axis=1), axis=0, return_index=True)[1]
        faces = faces[np.sort(first)]
    return owner, faces


def _mean(values, owner, count: int):
    import numpy as np

    total = np.zeros((count, values.shape[1]), dtype=np.float64)
    np.add.at(total, owner, values)
    seen = np.bincount(owner, minlength=count).astype(np.float64)[:, None]
    return total / np.maximum(seen, 1.0)


def decimate(shape: Shape, target: int) -> Shape:
    import numpy as np

    if not len(shape.faces):
        raise ValueError("Only a mesh can be decimated; a point cloud has no triangles.")
    if target < MIN_TRIANGLES:
        raise ValueError("Decimate to at least %d triangles." % MIN_TRIANGLES)
    if len(shape.faces) <= target:
        return shape
    low_cells, high_cells = 2, max(4, int(np.sqrt(shape.vertices)) * 2)
    best = None
    for _ in range(ROUNDS):
        cells = (low_cells + high_cells) // 2
        owner, faces = _cluster(shape, cells)
        if len(faces) > target:
            high_cells = cells
        else:
            best = (owner, faces)
            low_cells = cells
        if high_cells - low_cells <= 1:
            break
    if best is None:
        best = _cluster(shape, low_cells)
    owner, faces = best
    count = int(owner.max()) + 1
    positions = _mean(shape.positions, owner, count).astype(np.float32)
    colours = np.clip(np.round(_mean(shape.colours.astype(np.float64), owner, count)), 0, 255).astype(np.uint8)
    uvs = None if shape.uvs is None else _mean(shape.uvs, owner, count).astype(np.float32)
    normals = None
    if shape.normals is not None:
        summed = _mean(shape.normals, owner, count)
        length = np.linalg.norm(summed, axis=1, keepdims=True)
        normals = (summed / np.maximum(length, 1e-12)).astype(np.float32)
    used = np.unique(faces)
    index = np.full(count, -1, dtype=np.int64)
    index[used] = np.arange(used.size)
    return Shape(
        positions[used],
        colours[used],
        index[faces].astype(np.uint32),
        None if uvs is None else uvs[used],
        None if normals is None else normals[used],
    )
