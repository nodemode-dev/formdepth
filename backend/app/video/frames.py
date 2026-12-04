import subprocess
from pathlib import Path

from app.video import ffmpeg

EXTENSIONS = (".mp4", ".mov", ".m4v", ".webm", ".mkv", ".avi")
FOLDER = "frames"
PATTERN = "%06d.jpg"
MAX_FRAMES = 20000
TIMEOUT = 3600


def frame_path(item_folder: Path, index: int) -> Path:
    return item_folder / FOLDER / (PATTERN % (index + 1))


def extract(source: Path, item_folder: Path) -> dict:
    meta = ffmpeg.probe(source)
    if meta["frames"] > MAX_FRAMES:
        raise ValueError("%s has %d frames; FormDepth takes clips of up to %d frames. Trim it first." % (source.name, meta["frames"], MAX_FRAMES))
    out = item_folder / FOLDER
    out.mkdir(parents=True, exist_ok=True)
    tool = ffmpeg.require("ffmpeg")
    try:
        done = subprocess.run([tool, "-v", "error", "-nostdin", "-y", "-i", str(source), "-map", "0:v:0", "-fps_mode", "passthrough", "-q:v", "2", str(out / PATTERN)], capture_output=True, text=True, timeout=TIMEOUT)
    except (OSError, subprocess.SubprocessError) as exc:
        raise ValueError("FFmpeg could not read the frames of %s: %s." % (source.name, exc))
    if done.returncode != 0:
        raise ValueError("FFmpeg could not read the frames of %s: %s" % (source.name, (done.stderr.strip().splitlines() or ["no message"])[-1]))
    count = len(list(out.glob("*.jpg")))
    if not count:
        raise ValueError("FFmpeg found no frames in %s." % source.name)
    meta["frames"] = count
    return meta
