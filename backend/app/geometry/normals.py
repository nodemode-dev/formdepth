STYLES = ("opengl", "directx")


def points(values, cam: dict, metric: bool, scale: float = 0.3):
    import numpy as np

    height, width = values.shape
    u = (np.arange(width, dtype=np.float32) + 0.5) / width
    v = (np.arange(height, dtype=np.float32) + 0.5) / height
    uu, vv = np.meshgrid(u, v)
    if metric:
        z = values.astype(np.float32)
        return np.stack([(uu - cam["cx"]) / cam["fx"] * z, (vv - cam["cy"]) / cam["fy"] * z, z], axis=-1)
    aspect = width / height
    return np.stack([uu * aspect, vv, (1.0 - values.astype(np.float32)) * scale], axis=-1)


def from_points(cloud, metric: bool = True):
    import numpy as np

    dx = np.zeros_like(cloud)
    dy = np.zeros_like(cloud)
    dx[:, 1:-1] = cloud[:, 2:] - cloud[:, :-2]
    dx[:, 0], dx[:, -1] = cloud[:, 1] - cloud[:, 0], cloud[:, -1] - cloud[:, -2]
    dy[1:-1] = cloud[2:] - cloud[:-2]
    dy[0], dy[-1] = cloud[1] - cloud[0], cloud[-1] - cloud[-2]
    n = np.cross(dy, dx)
    length = np.linalg.norm(n, axis=-1, keepdims=True)
    n = np.where(length > 1e-12, n / np.maximum(length, 1e-12), np.array([0.0, 0.0, -1.0], dtype=np.float32))
    flip = (n * cloud).sum(axis=-1) > 0 if metric else n[..., 2] > 0
    n[flip] *= -1
    return n.astype(np.float32)


def from_depth(values, cam: dict, metric: bool, unit=None, scale: float = 0.3):
    return from_points(points(values if metric else unit, cam, metric, scale), metric)


def encode(normals, style: str = "opengl"):
    import numpy as np

    if style not in STYLES:
        raise ValueError("A normal map is opengl or directx, not %s." % style)
    gl = np.stack([normals[..., 0], -normals[..., 1], -normals[..., 2]], axis=-1)
    if style == "directx":
        gl[..., 1] *= -1
    return np.clip((gl + 1.0) * 0.5, 0.0, 1.0).astype(np.float32)
