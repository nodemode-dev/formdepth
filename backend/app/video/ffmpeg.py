import json
import os
import shutil
import subprocess
import sys
from fractions import Fraction
from pathlib import Path

PLACES = (
    "/opt/homebrew/bin", "/usr/local/bin", "/opt/local/bin", "/usr/bin", "/snap/bin",
    "C:\\ffmpeg\\bin", "C:\\Program Files\\ffmpeg\\bin", "C:\\ProgramData\\chocolatey\\bin",
    "%LOCALAPPDATA%\\Microsoft\\WinGet\\Links", "%USERPROFILE%\\scoop\\shims",
)
INSTALL = {
    "darwin": "brew install ffmpeg",
    "win32": "winget install Gyan.FFmpeg",
}
TIMEOUT = 60


class Missing(RuntimeError):
    pass


def _exe(name: str) -> str:
    return name + (".exe" if sys.platform.startswith("win") else "")


def find(name: str) -> str | None:
    given = os.environ.get("FORMDEPTH_" + name.upper())
    if given and Path(given).is_file():
        return given
    found = shutil.which(name)
    if found:
        return found
    for place in PLACES:
        place = os.path.expandvars(place)
        if "%" in place:
            continue
        candidate = Path(place) / _exe(name)
        if candidate.is_file():
            return str(candidate)
    return None


def install_line() -> str:
    return INSTALL.get(sys.platform, "your system's package manager (for example sudo apt install ffmpeg)")


def require(name: str = "ffmpeg") -> str:
    if hasattr(sys, "getandroidapilevel") or os.environ.get("FORMDEPTH_PLATFORM") == "android":
        raise Missing("not_on_android: video is not available in FormDepth for Android: Android runs no FFmpeg from an app's own storage, and this build carries none. Use FormDepth on a computer for video.")
    found = find(name)
    if not found:
        raise Missing("ffmpeg_missing: video needs FFmpeg, a separate program FormDepth does not bundle. Install it with %s, or point FORMDEPTH_%s at it, then try again." % (install_line(), name.upper()))
    return found


def report() -> dict:
    out = {}
    for name in ("ffmpeg", "ffprobe"):
        path = find(name)
        version = ""
        if path:
            try:
                first = subprocess.run([path, "-version"], capture_output=True, text=True, timeout=10).stdout.splitlines()[:1]
                version = first[0].split(" Copyright")[0] if first else ""
            except (OSError, subprocess.SubprocessError):
                version = ""
        out[name] = {"path": path, "version": version}
    out["install"] = install_line()
    return out


def probe(path) -> dict:
    tool = require("ffprobe")
    try:
        answer = subprocess.run(
            [tool, "-v", "error", "-select_streams", "v:0", "-show_entries", "stream=width,height,r_frame_rate,nb_frames,codec_name:format=duration", "-of", "json", str(path)],
            capture_output=True, text=True, timeout=TIMEOUT,
        )
    except (OSError, subprocess.SubprocessError) as exc:
        raise ValueError("FFprobe could not read %s: %s." % (Path(path).name, exc))
    try:
        data = json.loads(answer.stdout or "{}")
        stream = data["streams"][0]
    except (ValueError, KeyError, IndexError):
        raise ValueError("%s has no video FFprobe can read." % Path(path).name)
    rate = Fraction(stream.get("r_frame_rate") or "0/1")
    fps = float(rate) if rate else 0.0
    duration = float((data.get("format") or {}).get("duration") or 0.0)
    frames = int(stream.get("nb_frames") or 0) or int(round(duration * fps))
    return {"width": int(stream["width"]), "height": int(stream["height"]), "fps": round(fps, 4), "rate": str(rate), "frames": frames, "duration": round(duration, 3), "codec": stream.get("codec_name", "")}
