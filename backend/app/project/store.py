import copy
import json
import os
import shutil
import threading
import time
from pathlib import Path

from app.core import config
from app.doc import events

FORMAT = "formdepth-project"
FILE_NAME = "project.json"
MAX_ITEMS = 500
MAX_BYTES = 200 * 1024 * 1024
NAME_MAX = 120


class ProjectError(ValueError):
    pass


class Project:
    def __init__(self, folder: Path) -> None:
        self.folder = folder
        self.lock = threading.RLock()
        self.items: list[dict] = []
        self.results: dict[str, list[dict]] = {}
        self.revision = 0
        self.next_id = 1
        self.load()

    def load(self) -> None:
        try:
            data = json.loads((self.folder / FILE_NAME).read_text(encoding="utf-8"))
        except (OSError, ValueError):
            return
        if not isinstance(data, dict) or data.get("format") != FORMAT:
            return
        self.items = [i for i in data.get("items", []) if isinstance(i, dict) and "id" in i and "file" in i]
        results = data.get("results")
        self.results = results if isinstance(results, dict) else {}
        self.revision = int(data.get("revision") or 0)
        self.next_id = max(int(data.get("next") or 1), 1)

    def _save(self) -> None:
        self.revision += 1
        body = {"format": FORMAT, "version": 1, "revision": self.revision, "next": self.next_id, "items": self.items, "results": self.results}
        self.folder.mkdir(parents=True, exist_ok=True)
        target = self.folder / FILE_NAME
        temp = target.with_name(FILE_NAME + ".part")
        temp.write_text(json.dumps(body, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
        os.replace(temp, target)
        events.publish({"type": "project", "revision": self.revision})

    def snapshot(self) -> dict:
        with self.lock:
            return {"revision": self.revision, "items": copy.deepcopy(self.items), "results": copy.deepcopy(self.results), "folder": str(self.folder)}

    def item(self, item_id: str) -> dict:
        with self.lock:
            for entry in self.items:
                if entry["id"] == item_id:
                    return copy.deepcopy(entry)
        raise ProjectError("There is no item %s. project.list gives every id." % item_id)

    def item_dir(self, item_id: str) -> Path:
        return self.folder / "items" / item_id

    def source(self, item_id: str) -> Path:
        return self.item_dir(item_id) / self.item(item_id)["file"]

    def _new(self, name: str, suffix: str, write) -> dict:
        from app.depth import images

        with self.lock:
            if len(self.items) >= MAX_ITEMS:
                raise ProjectError("A project holds up to %d pictures. Remove some first." % MAX_ITEMS)
            item_id = "i%d" % self.next_id
            folder = self.item_dir(item_id)
            folder.mkdir(parents=True, exist_ok=True)
            target = folder / ("source" + suffix)
            try:
                write(target)
                picture = images.read(target)
            except ImportError:
                from app.depth import runtime

                shutil.rmtree(folder, ignore_errors=True)
                raise ProjectError(runtime.missing("onnx"))
            except (OSError, ValueError) as exc:
                shutil.rmtree(folder, ignore_errors=True)
                raise ProjectError("%s could not be read as a picture, so it was not added (%s)." % (name, type(exc).__name__))
            width, height = picture.size
            entry = {"id": item_id, "name": name[:NAME_MAX], "file": target.name, "width": width, "height": height, "added": time.strftime("%Y-%m-%dT%H:%M:%S%z")}
            self.next_id += 1
            self.items.append(entry)
            self._save()
            return copy.deepcopy(entry)

    def add_path(self, path: str) -> dict:
        from app.depth.images import EXTENSIONS

        source = Path(path).expanduser()
        if not source.is_file():
            raise ProjectError("There is no file %s." % source)
        if source.suffix.lower() not in EXTENSIONS:
            raise ProjectError("%s is not a picture FormDepth reads (%s)." % (source.name, ", ".join(EXTENSIONS)))
        if source.stat().st_size > MAX_BYTES:
            raise ProjectError("%s is larger than %d MB." % (source.name, MAX_BYTES >> 20))
        return self._new(source.name, source.suffix.lower(), lambda target: shutil.copyfile(source, target))

    def add_bytes(self, name: str, data: bytes) -> dict:
        from app.depth.images import EXTENSIONS

        suffix = Path(name).suffix.lower()
        if suffix not in EXTENSIONS:
            raise ProjectError("%s is not a picture FormDepth reads (%s)." % (name, ", ".join(EXTENSIONS)))
        if len(data) > MAX_BYTES:
            raise ProjectError("%s is larger than %d MB." % (name, MAX_BYTES >> 20))
        return self._new(Path(name).name, suffix, lambda target: target.write_bytes(data))

    def remove(self, item_id: str) -> dict:
        with self.lock:
            entry = self.item(item_id)
            self.items = [i for i in self.items if i["id"] != item_id]
            self.results.pop(item_id, None)
            shutil.rmtree(self.item_dir(item_id), ignore_errors=True)
            self._save()
            return entry

    def clear(self) -> int:
        with self.lock:
            count = len(self.items)
            for entry in self.items:
                shutil.rmtree(self.item_dir(entry["id"]), ignore_errors=True)
            self.items, self.results = [], {}
            self._save()
            return count

    def add_result(self, item_id: str, result: dict) -> dict:
        with self.lock:
            self.item(item_id)
            kept = [r for r in self.results.get(item_id, []) if r.get("id") != result["id"]]
            kept.append(result)
            self.results[item_id] = kept
            self._save()
            return copy.deepcopy(result)


_project: dict = {"value": None}
_project_lock = threading.Lock()


def project() -> Project:
    with _project_lock:
        if _project["value"] is None:
            _project["value"] = Project(config.data_dir() / "project")
        return _project["value"]
