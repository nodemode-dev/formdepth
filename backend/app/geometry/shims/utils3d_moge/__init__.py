from types import SimpleNamespace


def _intrinsics_from_focal_center(fx, fy, cx, cy):
    import torch

    zeros, ones = torch.zeros_like(fx), torch.ones_like(fx)
    cx = torch.as_tensor(cx, dtype=fx.dtype, device=fx.device).expand_as(fx)
    cy = torch.as_tensor(cy, dtype=fx.dtype, device=fx.device).expand_as(fx)
    return torch.stack([fx, zeros, cx, zeros, fy, cy, zeros, zeros, ones], dim=-1).unflatten(-1, (3, 3))


def _depth_map_to_point_map(depth, intrinsics):
    import torch

    height, width = depth.shape[-2:]
    u = torch.linspace(0.5 / width, 1 - 0.5 / width, width, dtype=depth.dtype, device=depth.device)
    v = torch.linspace(0.5 / height, 1 - 0.5 / height, height, dtype=depth.dtype, device=depth.device)
    vv, uu = torch.meshgrid(v, u, indexing="ij")
    fx = intrinsics[..., 0, 0][..., None, None]
    fy = intrinsics[..., 1, 1][..., None, None]
    cx = intrinsics[..., 0, 2][..., None, None]
    cy = intrinsics[..., 1, 2][..., None, None]
    return torch.stack([(uu - cx) / fx * depth, (vv - cy) / fy * depth, depth], dim=-1)


pt = SimpleNamespace(intrinsics_from_focal_center=_intrinsics_from_focal_center, depth_map_to_point_map=_depth_map_to_point_map)
np = SimpleNamespace()
