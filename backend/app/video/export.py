import subprocess
import tempfile
from pathlib import Path

from app.depth import adjust, colour
from app.depth.exr import encode as exr_encode
from app.depth.result import DISPARITY
from app.project.store import ProjectError, project
from app.video import ffmpeg

KINDS = ("mp4", "png16", "png8", "exr")
CODECS = (["-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "16", "-preset", "medium"], ["-c:v", "mpeg4", "-q:v", "2"])
TIMEOUT = 3600


def _result(item_id: str, result_id: str) -> tuple[dict, dict]:
    store = project()
    entry = store.item(item_id)
    found = next((r for r in store.snapshot()["results"].get(item_id, []) if r["id"] == result_id and r.get("video")), None)
    if found is None:
        raise ProjectError("Item %s has no video result %s." % (item_id, result_id))
    return entry, found


def _unit(found: dict, index: int):
    import cv2
    import numpy as np

    data = cv2.imread(found["files"]["png16"] % (index + 1), cv2.IMREAD_UNCHANGED)
    if data is None:
        raise ProjectError("Frame %d of %s is missing; run depth on the video again." % (index, found["id"]))
    return data.astype(np.float32) / 65535.0


def _raw(found: dict, unit):
    low, high = float(found["low"]), float(found["high"])
    near_high = found["kind"] == DISPARITY
    turned = unit if near_high == bool(found.get("nearWhite", True)) else 1.0 - unit
    return (low + turned * (high - low)).astype("float32")


def export(item_id: str, result_id: str, folder: str, kind: str, settings: adjust.Settings, cmap: str) -> dict:
    import cv2
    import numpy as np

    if kind not in KINDS:
        raise ValueError("A video exports as %s, not %s." % (", ".join(KINDS), kind))
    if cmap:
        colour.lut(cmap)
    entry, found = _result(item_id, result_id)
    target = Path(folder).expanduser()
    target.mkdir(parents=True, exist_ok=True)
    stem = "%s_%s" % (Path(entry["name"]).stem or item_id, result_id.replace("@", "-"))
    frames = range(int(found["first"]), int(found["last"]) + 1)
    if kind == "mp4":
        tool = ffmpeg.require("ffmpeg")
        with tempfile.TemporaryDirectory(prefix="formdepth-enc-") as temp:
            for n, index in enumerate(frames):
                shaped = adjust.apply(_unit(found, index), settings)
                picture = cv2.cvtColor(colour.apply(shaped, cmap), cv2.COLOR_RGB2BGR) if cmap else np.round(shaped * 255.0).astype(np.uint8)
                cv2.imwrite(str(Path(temp) / ("%06d.png" % (n + 1))), picture)
            out = target / (stem + ("_depth_%s.mp4" % cmap if cmap else "_depth.mp4"))
            message = ""
            for codec in CODECS:
                done = subprocess.run([tool, "-v", "error", "-nostdin", "-y", "-framerate", str(found.get("fps") or 25), "-i", str(Path(temp) / "%06d.png"), "-vf", "pad=ceil(iw/2)*2:ceil(ih/2)*2", *codec, str(out)], capture_output=True, text=True, timeout=TIMEOUT)
                if done.returncode == 0:
                    return {"folder": str(target), "files": [str(out)], "codec": codec[1]}
                message = (done.stderr.strip().splitlines() or ["no message"])[-1]
            raise ValueError("FFmpeg could not encode the depth video: %s" % message)
    sub = target / (stem + "_" + kind)
    sub.mkdir(exist_ok=True)
    written = []
    for index in frames:
        unit = _unit(found, index)
        name = sub / ("%s_%06d" % (stem, index + 1))
        if kind == "exr":
            path = name.with_suffix(".exr")
            path.write_bytes(exr_encode(_raw(found, unit)))
        else:
            shaped = adjust.apply(unit, settings)
            path = name.with_suffix(".png")
            scale, dtype = (65535.0, np.uint16) if kind == "png16" else (255.0, np.uint8)
            ok, data = cv2.imencode(".png", np.round(shaped * scale).astype(dtype))
            path.write_bytes(data.tobytes())
        written.append(str(path))
    return {"folder": str(sub), "files": written[:3] + (["..."] if len(written) > 3 else []), "count": len(written)}
