import json
import os
import time
from pathlib import Path

from app.core import config

FILE_NAME = "engine.json"


def port() -> int:
    raw = os.environ.get("FORMDEPTH_PORT", "")
    return int(raw) if raw.isdigit() else config.BACKEND_PORT


def publish(data: Path) -> Path:
    record = {"app": config.APP_ID, "url": "http://127.0.0.1:%d" % port() if port() else None, "pid": os.getpid(), "version": config.VERSION, "started": time.strftime("%Y-%m-%dT%H:%M:%S%z"), "rpc": "/api/commands/run", "mcp": "/mcp"}
    target = data / FILE_NAME
    temp = target.with_name(FILE_NAME + ".part")
    temp.write_text(json.dumps(record, indent=2) + "\n", encoding="utf-8")
    os.replace(temp, target)
    return target


def withdraw(data: Path) -> None:
    target = data / FILE_NAME
    try:
        if json.loads(target.read_text(encoding="utf-8")).get("pid") == os.getpid():
            target.unlink()
    except (OSError, ValueError):
        pass
