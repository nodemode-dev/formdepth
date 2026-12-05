import os
import shutil
import subprocess
import sys
import threading
from pathlib import Path

from app.core import config
from app.depth import runtime
from app.doc import events

BUILDS = {
    "default": "",
    "cpu": "https://download.pytorch.org/whl/cpu",
}
REQUIREMENTS = "requirements-torch.txt"
CONSTRAINTS = "constraints.txt"
PLACES = (
    "/opt/homebrew/bin",
    "/usr/local/bin",
    "/usr/bin",
    "/Library/Frameworks/Python.framework/Versions/{want}/bin",
)

HIDDEN = {"creationflags": 0x08000000} if sys.platform.startswith("win") else {}

_lock = threading.Lock()
_job: dict = {}


class Busy(RuntimeError):
    pass


def _bundle(name: str) -> Path | None:
    base = getattr(sys, "_MEIPASS", None)
    found = Path(base) / "runtime" / name if base else config.BACKEND_DIR / name
    return found if found.is_file() else None


def _publish(status: str, **more) -> None:
    message = {"type": "runtime", "status": status}
    message.update(more)
    events.publish(message)


def _env() -> dict:
    env = dict(os.environ)
    for key in ("PYTHONPATH", "PYTHONHOME"):
        env.pop(key, None)
    for key in ("LD_LIBRARY_PATH", "DYLD_LIBRARY_PATH"):
        kept = env.pop(key + "_ORIG", None)
        if kept:
            env[key] = kept
        elif runtime.frozen():
            env.pop(key, None)
    env["PIP_DISABLE_PIP_VERSION_CHECK"] = "1"
    return env


def _version_of(command: list[str]) -> str:
    try:
        answer = subprocess.run([*command, "-c", "import sys; print('%d.%d' % sys.version_info[:2])"], capture_output=True, text=True, timeout=20, env=_env(), **HIDDEN)
    except (OSError, subprocess.SubprocessError):
        return ""
    return answer.stdout.strip() if answer.returncode == 0 else ""


def base_python() -> list[str] | None:
    want = runtime.python_wanted()
    tries: list[list[str]] = []
    if sys.platform.startswith("win"):
        tries.append(["py", "-" + want])
    tries += [["python" + want], ["python3"], ["python"]]
    for command in tries:
        found = shutil.which(command[0])
        if found and _version_of([found, *command[1:]]) == want:
            return [found, *command[1:]]
    for place in PLACES:
        candidate = Path(place.format(want=want)) / ("python" + want)
        if candidate.is_file() and _version_of([str(candidate)]) == want:
            return [str(candidate)]
    return None


def _target_python() -> Path:
    if not runtime.frozen():
        return Path(sys.executable)
    base = runtime.folder()
    return base / ("Scripts/python.exe" if sys.platform.startswith("win") else "bin/python")


def _run(command: list[str], stop: threading.Event, step: str) -> None:
    process = subprocess.Popen(command, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True, env=_env(), **HIDDEN)
    _job["process"] = process
    tail: list[str] = []
    for line in process.stdout:
        line = line.strip()
        if not line:
            continue
        tail = (tail + [line])[-12:]
        if line.startswith(("Collecting", "Downloading", "Installing", "Successfully")):
            _publish("installing", step=step, line=line[:200])
        if stop.is_set():
            process.terminate()
    process.wait()
    _job["process"] = None
    if stop.is_set():
        raise InterruptedError()
    if process.returncode != 0:
        raise RuntimeError("%s failed: %s" % (step, " / ".join(tail[-4:]) or "pip ended with %d" % process.returncode))


def _work(build: str, stop: threading.Event) -> None:
    try:
        python = _target_python()
        if runtime.frozen() and not python.is_file():
            base = base_python()
            if not base:
                raise RuntimeError("PyTorch runs inside FormDepth's engine, which is Python %s, and no Python %s was found on this computer. Install Python %s from python.org, then try again." % ((runtime.python_wanted(),) * 3))
            _publish("installing", step="environment", line="Making the runtime folder with %s" % " ".join(base))
            runtime.folder().parent.mkdir(parents=True, exist_ok=True)
            _run([*base, "-m", "venv", str(runtime.folder())], stop, "Making the runtime folder")
        requirements = _bundle(REQUIREMENTS)
        if not requirements:
            raise RuntimeError("this copy of FormDepth has no %s to install from; install FormDepth again from its release" % REQUIREMENTS)
        pip = [str(python), "-m", "pip", "install", "--progress-bar", "off"]
        constraints = _bundle(CONSTRAINTS)
        if constraints:
            pip += ["-c", str(constraints)]
        if BUILDS[build]:
            _run([str(python), "-m", "pip", "install", "--progress-bar", "off", "--no-deps", "torch", "torchvision", "--index-url", BUILDS[build]], stop, "PyTorch")
        _run([*pip, "-r", str(requirements)], stop, "The PyTorch models' packages")
        outcome: dict = {"status": "installed"}
    except InterruptedError:
        outcome = {"status": "cancelled"}
    except Exception as exc:
        outcome = {"status": "failed", "error": str(exc) or type(exc).__name__}
    with _lock:
        _job.clear()
    found = runtime.report(fresh=True)
    if outcome["status"] == "installed" and not found["torch"].get("present"):
        outcome = {"status": "failed", "error": "the packages installed but PyTorch does not load in the engine: %s" % (found["torch"].get("error") or "not found")}
    status = outcome.pop("status")
    _publish(status, runtime=found, **outcome)


def running() -> bool:
    with _lock:
        return bool(_job)


def start(build: str = "default") -> dict:
    if build not in BUILDS:
        raise ValueError("build is default or cpu, not %s" % build)
    if runtime.report(fresh=True)["torch"].get("present"):
        return {"status": "installed"}
    with _lock:
        if _job:
            return {"status": "installing"}
        stop = threading.Event()
        thread = threading.Thread(target=_work, args=(build, stop), name="runtime-torch", daemon=True)
        _job.update({"stop": stop, "thread": thread, "process": None, "build": build})
    _publish("installing", step="start", line="")
    thread.start()
    return {"status": "installing", "build": build}


def cancel() -> dict:
    with _lock:
        job = dict(_job)
    if not job:
        return {"status": "idle"}
    job["stop"].set()
    process = job.get("process")
    if process is not None and process.poll() is None:
        process.terminate()
    return {"status": "cancelling"}
