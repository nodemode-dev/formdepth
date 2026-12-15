import os
import sys
from pathlib import Path

from app import __version__

APP_ID = "formdepth"
APP_NAME = "FormDepth"
VERSION = __version__
FRONTEND_PORT = 5294
BACKEND_PORT = 8294
BACKEND_DIR = Path(__file__).resolve().parents[2]
REPO_DIR = Path(os.environ["FORMDEPTH_RESOURCES"]) if os.environ.get("FORMDEPTH_RESOURCES") else BACKEND_DIR.parent
PACKS_DIR = Path(getattr(sys, "_MEIPASS", BACKEND_DIR)) / "skills" if getattr(sys, "frozen", False) else REPO_DIR / "skills"


def _load_env_file() -> None:
    env_file = BACKEND_DIR / ".env"
    if not env_file.is_file():
        return
    for entry in env_file.read_text(encoding="utf-8").splitlines():
        entry = entry.strip()
        if not entry or entry.startswith("#") or "=" not in entry:
            continue
        key, _, value = entry.partition("=")
        key, value = key.strip(), value.strip()
        if key and value:
            os.environ.setdefault(key, value)


_load_env_file()


def _ensure(path: Path) -> Path:
    path.mkdir(parents=True, exist_ok=True)
    return path


def portable_dir() -> Path | None:
    frozen = getattr(sys, "frozen", False)
    beside = Path(sys.executable).resolve().parent if frozen else BACKEND_DIR
    marker = frozen and any((beside / name).is_file() for name in ("portable", "portable.txt"))
    if os.environ.get("FORMDEPTH_PORTABLE") == "1" or marker:
        return beside / "FormDepthData"
    return None


def platform_data_dir() -> Path:
    home = Path.home()
    if sys.platform == "darwin":
        return home / "Library" / "Application Support" / "FormDepth"
    if sys.platform.startswith("win"):
        return Path(os.environ.get("APPDATA") or home / "AppData" / "Roaming") / "FormDepth"
    base = Path(os.environ.get("XDG_DATA_HOME") or ".")
    return (base if base.is_absolute() else home / ".local" / "share") / "FormDepth"


def data_dir() -> Path:
    raw = os.environ.get("FORMDEPTH_DATA_DIR")
    if raw:
        return _ensure(Path(raw).expanduser())
    portable = portable_dir()
    if portable:
        return _ensure(portable)
    return _ensure(platform_data_dir())


def data_mark() -> str:
    import hashlib

    return hashlib.sha256(str(data_dir().resolve()).encode("utf-8")).hexdigest()[:16]


def data_dir_source() -> str:
    if os.environ.get("FORMDEPTH_DATA_DIR"):
        return "override"
    return "portable" if portable_dir() else "default"


def dist_dir() -> Path | None:
    raw = os.environ.get("FORMDEPTH_DIST")
    folder = Path(raw).expanduser() if raw else REPO_DIR / "frontend" / "dist"
    return folder if (folder / "index.html").is_file() else None


def is_desktop() -> bool:
    return os.environ.get("FORMDEPTH_DESKTOP") == "1"


def is_android() -> bool:
    return os.environ.get("FORMDEPTH_PLATFORM") == "android" or hasattr(sys, "getandroidapilevel")


def not_on_android(what: str) -> str:
    return f"not_on_android: {what} is not available in FormDepth for Android. Use FormDepth on a computer for it."


def cors_origins() -> list[str]:
    raw = os.environ.get("FORMDEPTH_CORS_ORIGINS")
    if raw:
        return [item.strip() for item in raw.split(",") if item.strip()]
    return [f"http://localhost:{FRONTEND_PORT}", f"http://127.0.0.1:{FRONTEND_PORT}"]


def allowed_origins() -> list[str]:
    preview = FRONTEND_PORT + 1
    return [
        *cors_origins(),
        f"http://localhost:{preview}",
        f"http://127.0.0.1:{preview}",
        f"http://127.0.0.1:{BACKEND_PORT}",
        "tauri://localhost",
        "http://tauri.localhost",
    ]
