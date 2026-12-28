import copy
import json
import os
import shutil
import threading
import time
from pathlib import Path

from app.core import aside, config
from app.doc import events
from app.video import ffmpeg
from app.video.frames import EXTENSIONS as VIDEO

FORMAT = "formdepth-project"
FILE_NAME = "project.json"
MAX_ITEMS = 500
MAX_BYTES = 200 * 1024 * 1024
MAX_VIDEO_BYTES = 8 * 1024 * 1024 * 1024
NAME_MAX = 120
MARK = "/project/items/"


class ProjectError(ValueError):
    pass


def upload_cap(name: str) -> int:
    return MAX_VIDEO_BYTES if Path(name).suffix.lower() in VIDEO else MAX_BYTES


class Project:
    def __init__(self, folder: Path) -> None:
        self.folder = folder
        self.lock = threading.RLock()
        self.items: list[dict] = []
        self.results: dict[str, list[dict]] = {}
        self.masks: dict[str, list[dict]] = {}
        self.revision = 0
        self.next_id = 1
        self.next_mask = 1
        self.damaged = ""
        self.locked = False
        self.load()

    def load(self) -> None:
        path = self.folder / FILE_NAME
        self.damaged, self.locked = "", False
        try:
            data = json.loads(path.read_text(encoding="utf-8"))
        except FileNotFoundError:
            self.damaged = next((p.name for p in self.folder.glob(FILE_NAME + aside.SUFFIX + "*")), "")
            return
        except OSError:
            self.damaged, self.locked = FILE_NAME, True
            return
        except ValueError:
            data = None
        if not isinstance(data, dict) or data.get("format") != FORMAT or not isinstance(data.get("items", []), list):
            kept = aside.keep(path)
            self.damaged, self.locked = kept or FILE_NAME, kept is None
            return
        self.items = [i for i in data.get("items", []) if isinstance(i, dict) and "id" in i and "file" in i]
        results = data.get("results")
        self.results = self._rebase(results) if isinstance(results, dict) else {}
        masks = data.get("masks")
        self.masks = self._rebase(masks) if isinstance(masks, dict) else {}
        self.revision = int(data.get("revision") or 0)
        self.next_id = max(int(data.get("next") or 1), 1)
        self.next_mask = max(int(data.get("nextMask") or 1), 1)

    def _rebase(self, value):
        if isinstance(value, dict):
            return {k: self._rebase(v) for k, v in value.items()}
        if isinstance(value, list):
            return [self._rebase(v) for v in value]
        if isinstance(value, str) and MARK in value.replace("\\", "/"):
            tail = value.replace("\\", "/").rsplit(MARK, 1)[1]
            return str(self.folder / "items" / Path(*tail.split("/")))
        return value

    def retry(self) -> None:
        with self.lock:
            if not self.locked:
                return
            self.load()
            if not self.locked:
                events.publish({"type": "project", "revision": self.revision})

    def _writable(self) -> None:
        if self.locked:
            raise ProjectError("%s could not be read, so nothing is saved over it. Close whatever holds it and try again." % FILE_NAME)

    def _save(self) -> None:
        self._writable()
        self.revision += 1
        body = {"format": FORMAT, "version": 1, "revision": self.revision, "next": self.next_id, "nextMask": self.next_mask, "items": self.items, "results": self.results, "masks": self.masks}
        self.folder.mkdir(parents=True, exist_ok=True)
        target = self.folder / FILE_NAME
        temp = target.with_name(FILE_NAME + ".part")
        temp.write_text(json.dumps(body, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
        os.replace(temp, target)
        events.publish({"type": "project", "revision": self.revision})

    def snapshot(self) -> dict:
        with self.lock:
            return {"revision": self.revision, "items": copy.deepcopy(self.items), "results": copy.deepcopy(self.results), "masks": copy.deepcopy(self.masks), "folder": str(self.folder), "damaged": self.damaged}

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
            self._writable()
            if len(self.items) >= MAX_ITEMS:
                raise ProjectError("A project holds up to %d pictures. Remove some first." % MAX_ITEMS)
            while self.item_dir("i%d" % self.next_id).exists():
                self.next_id += 1
            item_id = "i%d" % self.next_id
            folder = self.item_dir(item_id)
            folder.mkdir(parents=True, exist_ok=True)
            target = folder / ("source" + suffix)
            extra: dict = {"kind": "picture"}
            try:
                write(target)
                if suffix in VIDEO:
                    from app.video import frames

                    meta = frames.extract(target, folder)
                    width, height = meta["width"], meta["height"]
                    extra = {"kind": "video", "fps": meta["fps"], "rate": meta["rate"], "frames": meta["frames"], "duration": meta["duration"], "codec": meta["codec"]}
                else:
                    width, height = images.read(target).size
            except ffmpeg.Missing as exc:
                shutil.rmtree(folder, ignore_errors=True)
                raise ProjectError(str(exc))
            except ImportError:
                from app.depth import runtime

                shutil.rmtree(folder, ignore_errors=True)
                raise ProjectError(runtime.missing("onnx"))
            except (OSError, ValueError) as exc:
                shutil.rmtree(folder, ignore_errors=True)
                if suffix in VIDEO:
                    raise ProjectError("%s was not added: %s" % (name, str(exc).replace(target.name, "it")))
                raise ProjectError("%s could not be read as a picture, so it was not added (%s)." % (name, type(exc).__name__))
            entry = {"id": item_id, "name": name[:NAME_MAX], "file": target.name, "width": width, "height": height, "added": time.strftime("%Y-%m-%dT%H:%M:%S%z"), **extra}
            self.next_id += 1
            self.items.append(entry)
            self._save()
            return copy.deepcopy(entry)

    def add_path(self, path: str) -> dict:
        from app.depth.images import EXTENSIONS

        source = Path(path.strip()).expanduser()
        if not path.strip() or not source.is_absolute():
            raise ProjectError("A picture or video is added by its full path.")
        if not source.is_file():
            raise ProjectError("There is no file %s." % source)
        suffix = source.suffix.lower()
        if suffix not in EXTENSIONS and suffix not in VIDEO:
            raise ProjectError("%s is not a picture or video FormDepth reads (%s)." % (source.name, ", ".join(EXTENSIONS + VIDEO)))
        cap = MAX_VIDEO_BYTES if suffix in VIDEO else MAX_BYTES
        if source.stat().st_size > cap:
            raise ProjectError("%s is larger than %d MB." % (source.name, cap >> 20))
        return self._new(source.name, source.suffix.lower(), lambda target: shutil.copyfile(source, target))

    def _upload_suffix(self, name: str, size: int) -> str:
        from app.depth.images import EXTENSIONS

        suffix = Path(name).suffix.lower()
        if suffix not in EXTENSIONS and suffix not in VIDEO:
            raise ProjectError("%s is not a picture or video FormDepth reads (%s)." % (name, ", ".join(EXTENSIONS + VIDEO)))
        cap = upload_cap(name)
        if size > cap:
            raise ProjectError("%s is larger than %d MB." % (name, cap >> 20))
        return suffix

    def add_bytes(self, name: str, data: bytes) -> dict:
        suffix = self._upload_suffix(name, len(data))
        return self._new(Path(name).name, suffix, lambda target: target.write_bytes(data))

    def add_file(self, name: str, upload: Path) -> dict:
        suffix = self._upload_suffix(name, upload.stat().st_size)
        return self._new(Path(name).name, suffix, lambda target: os.replace(upload, target))

    def remove(self, item_id: str) -> dict:
        with self.lock:
            entry = self.item(item_id)
            self.items = [i for i in self.items if i["id"] != item_id]
            self.results.pop(item_id, None)
            self.masks.pop(item_id, None)
            shutil.rmtree(self.item_dir(item_id), ignore_errors=True)
            self._save()
            return entry

    def clear(self) -> int:
        with self.lock:
            count = len(self.items)
            for entry in self.items:
                shutil.rmtree(self.item_dir(entry["id"]), ignore_errors=True)
            self.items, self.results, self.masks = [], {}, {}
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

    def mask_dir(self, item_id: str) -> Path:
        return self.item_dir(item_id) / "masks"

    def new_mask_id(self) -> str:
        with self.lock:
            made = "m%d" % self.next_mask
            self.next_mask += 1
            return made

    def mask(self, item_id: str, mask_id: str) -> dict:
        with self.lock:
            for record in self.masks.get(item_id, []):
                if record["id"] == mask_id:
                    return copy.deepcopy(record)
        raise ProjectError("Item %s has no mask %s. project.list gives each item's masks." % (item_id, mask_id))

    def put_mask(self, item_id: str, record: dict) -> dict:
        with self.lock:
            self.item(item_id)
            kept = [m for m in self.masks.get(item_id, []) if m.get("id") != record["id"]]
            at = next((i for i, m in enumerate(self.masks.get(item_id, [])) if m.get("id") == record["id"]), len(kept))
            kept.insert(at, record)
            self.masks[item_id] = kept
            self._save()
            return copy.deepcopy(record)

    def drop_mask(self, item_id: str, mask_id: str) -> dict:
        with self.lock:
            record = self.mask(item_id, mask_id)
            self.masks[item_id] = [m for m in self.masks.get(item_id, []) if m["id"] != mask_id]
            if not self.masks[item_id]:
                self.masks.pop(item_id)
            shutil.rmtree(self.mask_dir(item_id) / mask_id, ignore_errors=True)
            self._save()
            return record


_project: dict = {"value": None}
_project_lock = threading.Lock()


def project() -> Project:
    with _project_lock:
        if _project["value"] is None:
            _project["value"] = Project(config.data_dir() / "project")
        found = _project["value"]
    if found.locked:
        found.retry()
    return found
