import json
import threading

from app import __version__
from app.automation import forms, granted
from app.cmd import registry, runner
from app.core import config
from app.doc.document import document
from app.services import consent

MODERN = "2026-07-28"
LEGACY = ("2025-11-25", "2025-06-18", "2025-03-26", "2024-11-05")
SUPPORTED = (MODERN,) + LEGACY
META_VERSION = "io.modelcontextprotocol/protocolVersion"
META_CAPS = "io.modelcontextprotocol/clientCapabilities"
META_INFO = "io.modelcontextprotocol/serverInfo"
MAX_TEXT = 60000
SERVER_INFO = {"name": "formdepth", "title": "FormDepth", "version": __version__}
INSTRUCTIONS = (
    "FormDepth keeps a project of pictures and videos with their depth maps and SAM 2.1 masks, a catalogue of models, and a short "
    "list of notes. Start with formdepth_status. formdepth_list_commands lists every command with its parameters; each also has its "
    "own tool, formdepth_ and the command's name with dots as underscores (depth.run is formdepth_depth_run), and "
    "formdepth_execute runs any of them by name; formdepth_project_list reads the project. Long work (downloads, depth "
    "runs, following a mask through a video) answers at once and is followed with the matching status command. Only changes to the "
    "notes are undo steps for formdepth_undo and formdepth_redo; project, model, depth and mask changes are not undone. MoGe-2 "
    "gives depth in metres with a camera and normals; depth.camera and depth.normals work for any result, and geometry.export "
    "writes meshes and points with the texture, normals and camera. The bridges hand results to other apps on this computer: "
    "bridge.send_blender (then Import Latest or Live in the FormDepth Link add-on), bridge.send_formsculpt (FormSculpt's GoF "
    "folder), bridge.send_formvis (a layer in FormVis, which asks the person) and bridge.send_formvfx. A change you "
    "make from outside the FormDepth window waits until the person allows it there; if they decline, say what you wanted to do "
    "instead of trying again."
)

PARSE_ERROR, INVALID_REQUEST, METHOD_NOT_FOUND, INVALID_PARAMS, INTERNAL = -32700, -32600, -32601, -32602, -32603
UNSUPPORTED_VERSION = -32022
OUTSIDE, TAB, HEADLESS = "outside", "tab", "headless"


class RpcError(Exception):
    def __init__(self, code: int, message: str, data=None):
        super().__init__(message)
        self.code, self.message, self.data = code, message, data


def _obj(props: dict, required=()) -> dict:
    out = {"type": "object", "properties": props, "additionalProperties": False}
    if required:
        out["required"] = list(required)
    return out


def _text(data) -> str:
    text = json.dumps(data, separators=(",", ":"), ensure_ascii=False)
    if len(text) > MAX_TEXT:
        text = text[:MAX_TEXT] + '..."truncated"'
    return text


def _result(data, error: bool = False) -> dict:
    out = {"content": [{"type": "text", "text": _text(data)}], "structuredContent": data if isinstance(data, dict) else {"value": data}}
    if error:
        out["isError"] = True
    return out


STEPS = {"steps": {"type": "integer", "minimum": 1, "maximum": 200, "description": "How many steps; 1 when omitted."}}


def t_status(server, a):
    doc = document()
    return _result({
        "app": config.APP_ID,
        "version": __version__,
        "revision": doc.revision,
        "notes": len(doc.notes),
        "commands": len(registry.commands()),
        "data_folder": str(config.data_dir()),
        "engine": "headless" if server.who == HEADLESS else "running",
        "outside_agents": consent.state()["choice"],
        "asks_every_time": [forms.tool_name(c.name) for c in registry.commands() if c.asks],
        "project": _project_counts(),
        "ready": _ready(),
    })


def _ready() -> dict:
    from app.depth import runtime
    from app.models import catalogue, store
    from app.video import ffmpeg

    seen = runtime.report()
    installed = [m for m in catalogue.MODELS if store.installed(m)]
    return {
        "onnx": bool(seen["onnx"].get("present")),
        "torch": bool(seen["torch"].get("present")),
        "ffmpeg": bool(ffmpeg.find("ffmpeg") and ffmpeg.find("ffprobe")),
        "models_installed": [m.id for m in installed],
        "models_runnable": [m.id for m in installed if runtime.ready(m.runner)],
    }


def _project_counts() -> dict:
    from app.project.store import ProjectError, project

    try:
        snap = project().snapshot()
    except (ProjectError, OSError):
        return {}
    items = snap.get("items", [])
    return {
        "pictures": sum(1 for i in items if i.get("kind") != "video"),
        "videos": sum(1 for i in items if i.get("kind") == "video"),
        "results": sum(len(r) for r in snap.get("results", {}).values()),
        "masks": sum(len(m) for m in snap.get("masks", {}).values()),
    }


def t_list_commands(server, a):
    items = registry.catalogue()
    word = str(a.get("filter") or "").lower()
    if word:
        items = [i for i in items if word in i["name"].lower() or word in i["title"].lower() or word in i["summary"].lower()]
    return _result({"total": len(items), "commands": [i | {"tool": forms.tool_name(i["name"])} for i in items]})


def t_get_doc(server, a):
    return _result(document().snapshot())


def t_execute(server, a):
    return server.run_command(a["command"], a.get("params") or {}, "formdepth_execute")


def t_undo(server, a):
    steps = int(a.get("steps", 1))
    server.gate("formdepth_undo", "undo the last change" if steps == 1 else "undo the last %d changes" % steps)
    return _result(runner.undo(steps))


def t_redo(server, a):
    steps = int(a.get("steps", 1))
    server.gate("formdepth_redo", "redo the last change that was undone" if steps == 1 else "redo the last %d changes that were undone" % steps)
    return _result(runner.redo(int(a.get("steps", 1))))


def t_view(server, a):
    from app.automation import views
    from app.project.store import ProjectError

    try:
        data, mime, about = views.render(a["item"], a.get("kind", "depth"), a.get("result", ""), a.get("mask", ""), a.get("frame"), int(a.get("side", views.LONG_SIDE)))
    except (views.ViewError, ProjectError, KeyError) as err:
        return _result({"ok": False, "error": str(err)}, True)
    return views.content(data, mime, about)


VIEW = {
    "item": {"type": "string", "maxLength": 20, "description": "The item's id from formdepth_project_list."},
    "kind": {"type": "string", "enum": ["picture", "depth", "colour", "normals", "mask", "overlay"], "description": "picture, depth (the grey map), colour (the map in Spectral), normals (made with formdepth_depth_normals), mask (its matte) or overlay (the mask tinted over the picture). Default depth."},
    "result": {"type": "string", "maxLength": 80, "description": "The result's id (model@size), for depth, colour and normals."},
    "mask": {"type": "string", "maxLength": 20, "description": "The mask's id, for mask and overlay."},
    "frame": {"type": "integer", "minimum": 0, "description": "For a video: the frame to show. Default its first."},
    "side": {"type": "integer", "minimum": 64, "maximum": 1536, "description": "The longer side in pixels. Default 768."},
}


def t_folders(server, a):
    return _result({"folders": [str(f) for f in granted.folders()], "output": str(granted.output_folder()),
                    "note": "An outside agent may read pictures and videos, and write exports, only in these folders. Each export goes into a new or empty folder inside them, so an agent never writes over a file."})


READ = {"read_only": True, "destructive": False, "idempotent": True, "open_world": False}
FIXED = [
    ("formdepth_status", "Read what this FormDepth is: its version, the document's revision and note count, how many commands there are, its data folder, whether the window's engine is running, the person's standing choice for outside agents (ask, allowed or blocked), the tools asked of the person every time, how many pictures, videos, depth results and masks the project holds, and what is ready for a first run (ready: onnx, torch, ffmpeg, the models installed and those that can run now). Call it first.", _obj({}),
     forms.hints(title="Read the app's status", **READ), t_status),
    ("formdepth_list_commands", "List the command catalogue: each command's name, title, one-sentence summary, typed parameters, whether it only reads, and the formdepth_* tool that runs it. An optional filter keeps the commands whose name, title or summary contains the word.", _obj({"filter": {"type": "string", "maxLength": 80}}),
     forms.hints(title="List the commands", **READ), t_list_commands),
    ("formdepth_get_doc", "Read the short notes list FormDepth keeps beside the project: {notes: [{id, text}], revision}. The notes are not the depth work: formdepth_project_list gives the pictures, videos, depth results and masks. The revision rises by one with every change to the notes, undo and redo included.", _obj({}),
     forms.hints(title="Read the notes list", **READ), t_get_doc),
    ("formdepth_folders", "List the folders an outside agent may use: the agent folder in FormDepth's data folder (created private to this user). project.add and video.probe read, and export.result, geometry.export and video.export write, only there; each export goes into a new or empty folder, so nothing is written over.", _obj({}),
     forms.hints(title="List the folders an agent may use", **READ), t_folders),
    ("formdepth_execute",
     "Run any command by name with a JSON object of its parameters, for example {command: 'note.add', params: {text: 'Buy milk'}}. formdepth_list_commands gives the names and parameters. Returns {ok, command, result, revision}. Prefer the command's own formdepth_* tool, whose hints say what it changes.",
     _obj({"command": {"type": "string", "maxLength": 120}, "params": {"type": "object"}}, ["command"]),
     forms.hints(title="Run a command by name", read_only=False, destructive=True, idempotent=False, open_world=False), t_execute),
    ("formdepth_undo", "Undo the last changes, one step per command. Returns {revision, labels, label}: the new revision and the titles of the commands taken back, newest first. Nothing to undo answers an empty labels list.", _obj(STEPS),
     forms.hints(title="Undo the last changes", read_only=False, destructive=False, idempotent=False, open_world=False), t_undo),
    ("formdepth_redo", "Redo changes that formdepth_undo took back, one step each. A new change after an undo empties what can be redone. Returns {revision, labels, label}.", _obj(STEPS),
     forms.hints(title="Redo undone changes", read_only=False, destructive=False, idempotent=False, open_world=False), t_redo),
    ("formdepth_view", "See a project item as an image: the picture (or a video's frame), a depth map in grey or colour, its normal map, a mask's matte, or the mask tinted over the picture, at most 768 pixels on the longer side unless side says otherwise. Use it to check a result before sending it on.", _obj(VIEW, ["item"]),
     forms.hints(title="See a picture, map or mask", **READ), t_view),
]

_tools_cache: list | None = None
_lock = threading.Lock()


def tool_list() -> list:
    global _tools_cache
    with _lock:
        if _tools_cache is None:
            fixed = [{"name": n, "title": a["title"], "description": d, "inputSchema": s, "annotations": a} for n, d, s, a, _ in FIXED]
            _tools_cache = sorted(fixed, key=lambda t: t["name"]) + forms.command_tools()
        return _tools_cache


def tool_names() -> list[str]:
    return [t["name"] for t in tool_list()]


def read_only_names() -> list[str]:
    return [t["name"] for t in tool_list() if t["annotations"]["readOnlyHint"]]


class Server:
    def __init__(self, who: str = OUTSIDE, client: str = ""):
        self.who = who
        self.client = client
        self.legacy = False
        self.handlers = {n: h for n, _, _, _, h in FIXED}

    def gate(self, tool: str, what: str = "", lines: tuple = (), always: bool = False) -> None:
        if self.who == TAB:
            if consent.allowed_without_asking(tool) is False:
                raise consent.Refused("The person has blocked agents in FormDepth. Nothing was changed.")
            if always:
                consent.ask(self.client, tool, what, lines, always=True)
            return
        if self.who == HEADLESS:
            standing = consent.allowed_without_asking(tool)
            if standing is False:
                raise consent.Refused("The person has blocked outside agents in FormDepth. Nothing was changed.")
            if always:
                raise consent.Refused("Downloads and hand-offs to other apps are asked of the person every time, and FormDepth is not open to ask. Ask the person to start the app, then try again.")
            if standing is True:
                return
            raise consent.Refused("FormDepth is not open, so nobody can allow this change. Ask the person to start the app, then try again; reading works without it.")
        consent.ask(self.client, tool, what, lines, always=always)

    def run_command(self, name: str, params, tool: str) -> dict:
        entry = registry.resolve(name)
        if entry is None:
            return _result({"ok": False, "error": "There is no command %s. formdepth_list_commands lists them." % name}, True)
        if entry.window_only:
            return _result({"ok": False, "error": entry.window_only_refusal(), "refused": True, "window_only": True}, True)
        refused = granted.refusal(entry.name, params)
        if refused:
            return _result({"ok": False, "command": entry.name, "error": refused, "refused": True}, True)
        if not entry.read_only:
            clean = entry.clean(params)
            lines = consent.plain_arguments(clean) if self.who != HEADLESS else ()
            self.gate(tool, consent.plain_command(entry.title, entry.name), lines, entry.asks)
            refused = granted.refusal(entry.name, params)
            if refused:
                return _result({"ok": False, "command": entry.name, "error": refused, "refused": True}, True)
        r = runner.run(name, params)
        return _result(r, not r["ok"])

    def capabilities(self) -> dict:
        return {"tools": {"listChanged": False}, "resources": {"listChanged": False}, "prompts": {"listChanged": False}}

    def meta_check(self, params: dict, era_hint: str) -> str:
        meta = params.get("_meta") if isinstance(params, dict) else None
        version = meta.get(META_VERSION) if isinstance(meta, dict) else None
        if version is None:
            if self.legacy or era_hint in LEGACY:
                return "legacy"
            raise RpcError(INVALID_PARAMS, "Missing _meta %s. Send server/discover first, or initialize for the earlier lifecycle." % META_VERSION)
        if version not in SUPPORTED:
            raise RpcError(UNSUPPORTED_VERSION, "Unsupported protocol version.", {"supported": list(SUPPORTED), "requested": version})
        if META_CAPS not in meta and version == MODERN:
            raise RpcError(INVALID_PARAMS, "Missing _meta %s." % META_CAPS)
        return "modern" if version == MODERN else "legacy"

    def initialize(self, params: dict) -> dict:
        wanted = (params or {}).get("protocolVersion")
        version = wanted if wanted in LEGACY else LEGACY[0]
        self.legacy = True
        info = (params or {}).get("clientInfo")
        if not self.client and isinstance(info, dict) and isinstance(info.get("name"), str):
            self.client = info["name"][: consent.NAME_MAX]
        return {"protocolVersion": version, "capabilities": self.capabilities(), "serverInfo": SERVER_INFO, "instructions": INSTRUCTIONS}

    def discover(self) -> dict:
        return {"resultType": "complete", "supportedVersions": list(SUPPORTED), "capabilities": self.capabilities(), "_meta": {META_INFO: SERVER_INFO}, "instructions": INSTRUCTIONS, "ttlMs": 60000, "cacheScope": "public"}

    def call_tool(self, params: dict) -> dict:
        if not isinstance(params, dict) or not isinstance(params.get("name"), str):
            raise RpcError(INVALID_PARAMS, "tools/call needs a tool name.")
        name = params["name"]
        args = params.get("arguments") or {}
        if not isinstance(args, dict):
            raise RpcError(INVALID_PARAMS, "Tool arguments must be an object.")
        tool = next((t for t in tool_list() if t["name"] == name), None)
        if tool is None:
            raise RpcError(INVALID_PARAMS, "Unknown tool: %s. formdepth_list_commands lists the commands; formdepth_execute runs any of them by name." % name)
        bad = forms.validate(args, tool["inputSchema"])
        if bad:
            return _result({"ok": False, "error": "%s %s" % (bad, forms.takes(tool["inputSchema"]))}, True)
        try:
            handler = self.handlers.get(name)
            if handler is not None:
                return handler(self, args)
            return self.run_command(forms.command_of(name) or "", args, name)
        except consent.Refused as err:
            return _result({"ok": False, "error": str(err), "refused": True}, True)
        except (LookupError, registry.CommandError) as err:
            return _result({"ok": False, "error": str(err)}, True)
        except Exception as err:
            return _result({"ok": False, "error": "%s: %s" % (type(err).__name__, err)}, True)

    def dispatch(self, method: str, params: dict, era: str) -> dict:
        lists = {"tools/list": "tools", "resources/list": "resources", "resources/templates/list": "resourceTemplates", "prompts/list": "prompts"}
        if method in lists:
            from app.automation import prompts, resources

            out = {lists[method]: tool_list() if method == "tools/list" else resources.listing() if method == "resources/list" else prompts.listing() if method == "prompts/list" else []}
            if era == "modern":
                out.update({"ttlMs": 60000, "cacheScope": "public"})
            return out
        if method == "tools/call":
            return self.call_tool(params)
        if method == "resources/read":
            from app.automation import resources

            uri = params.get("uri") if isinstance(params, dict) else None
            if not isinstance(uri, str):
                raise RpcError(INVALID_PARAMS, "resources/read needs a uri.")
            found = resources.read(uri)
            if found is None:
                raise RpcError(INVALID_PARAMS, "There is no resource %s; resources/list gives them." % uri)
            return {"contents": [found]}
        if method == "prompts/get":
            from app.automation import prompts

            name = params.get("name") if isinstance(params, dict) else None
            args = params.get("arguments") if isinstance(params, dict) else None
            try:
                found = prompts.get(name if isinstance(name, str) else "", args if isinstance(args, dict) else {})
            except ValueError as err:
                raise RpcError(INVALID_PARAMS, str(err))
            if found is None:
                raise RpcError(INVALID_PARAMS, "There is no prompt %s; prompts/list gives them." % name)
            return found
        raise RpcError(METHOD_NOT_FOUND, "Method not found: %s." % method)

    def handle(self, msg, era_hint: str = "") -> dict | None:
        if not isinstance(msg, dict) or msg.get("jsonrpc") != "2.0":
            return {"jsonrpc": "2.0", "id": None, "error": {"code": INVALID_REQUEST, "message": "Not a JSON-RPC 2.0 message."}}
        method = msg.get("method")
        has_id = "id" in msg and msg["id"] is not None
        if not isinstance(method, str):
            return None if "result" in msg or "error" in msg else {"jsonrpc": "2.0", "id": msg.get("id"), "error": {"code": INVALID_REQUEST, "message": "A request needs a method."}}
        if not has_id:
            return None
        rid = msg["id"]
        params = msg.get("params") or {}
        try:
            if method == "initialize":
                result = self.initialize(params)
            elif method == "server/discover":
                meta = params.get("_meta") if isinstance(params, dict) else None
                if isinstance(meta, dict) and META_VERSION in meta and meta[META_VERSION] not in SUPPORTED:
                    raise RpcError(UNSUPPORTED_VERSION, "Unsupported protocol version.", {"supported": list(SUPPORTED), "requested": meta[META_VERSION]})
                result = self.discover()
            elif method == "ping":
                result = {}
            else:
                era = self.meta_check(params, era_hint)
                result = self.dispatch(method, params, era)
                if era == "modern":
                    result.setdefault("resultType", "complete")
                    result.setdefault("_meta", {})[META_INFO] = SERVER_INFO
            return {"jsonrpc": "2.0", "id": rid, "result": result}
        except RpcError as err:
            error = {"code": err.code, "message": err.message}
            if err.data is not None:
                error["data"] = err.data
            return {"jsonrpc": "2.0", "id": rid, "error": error}
        except Exception as err:
            return {"jsonrpc": "2.0", "id": rid, "error": {"code": INTERNAL, "message": "%s: %s" % (type(err).__name__, err)}}

    def handle_text(self, text: str, era_hint: str = "") -> str | None:
        try:
            msg = json.loads(text)
        except ValueError:
            return json.dumps({"jsonrpc": "2.0", "id": None, "error": {"code": PARSE_ERROR, "message": "Parse error."}})
        if isinstance(msg, list):
            out = [r for r in (self.handle(m, era_hint) for m in msg) if r is not None]
            return json.dumps(out) if out else None
        reply = self.handle(msg, era_hint)
        return json.dumps(reply, separators=(",", ":")) if reply is not None else None
