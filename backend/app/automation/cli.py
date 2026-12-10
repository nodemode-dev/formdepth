import json
import os
import sys
import tempfile

EXIT_OK, EXIT_FAILED, EXIT_USAGE = 0, 1, 2
HELP = """usage: formdepth-engine <command> [options]

  commands [FILTER]                  print the command catalogue as JSON
  run NAME [PARAMS]                  run a command; PARAMS is a JSON object, or key=value words
  doc                                print the notes and the revision
  depth run PICTURE... [--model ID] [--size N] [--formats LIST] [--colour-map NAME] [--out DIR] [--far-white]
                                     make depth maps here, without the engine, beside each picture or in
                                     DIR; model dav2-small and formats png16,tiff32 when omitted
  view ITEM [--kind KIND] [--result ID] [--mask ID] [--frame N] [--side N] [--out FILE]
                                     write a project picture, depth map (grey or colour), normal map,
                                     mask or mask overlay as an image, as formdepth_view shows it
  undo [N]                           undo the last N changes (1 when omitted)
  redo [N]                           redo N changes undo took back
  mcp [--connect HOST:PORT|auto] [--headless]
                                     MCP server on standard input and output: a bridge to the
                                     running engine when one answers, else headless

shared: --settings-dir DIR (empty means a throwaway folder), --compact, --version, --help
Each command prints one JSON object. When the engine is running the command goes through it,
so the window shows the change; otherwise it runs here on the same data folder.
exit codes: 0 success, 1 a command failed, 2 usage error
"""


class Usage(Exception):
    pass


class Failed(Exception):
    pass


def err(text: str) -> None:
    sys.stderr.write(text + "\n")
    sys.stderr.flush()


def out(obj, compact: bool = False) -> None:
    text = json.dumps(obj, separators=(",", ":") if compact else None, indent=None if compact else 2, ensure_ascii=False)
    try:
        sys.stdout.write(text + "\n")
        sys.stdout.flush()
    except BrokenPipeError:
        pass


def split(argv: list, valued: tuple = ("--settings-dir", "--connect"), flags: tuple = ("--compact", "--headless")) -> tuple[list, dict]:
    pos, opts = [], {}
    i = 0
    while i < len(argv):
        token = argv[i]
        name, eq, inline = token.partition("=")
        if token == "--":
            pos.extend(argv[i + 1:])
            break
        if name in valued:
            if eq:
                opts[name] = inline
            else:
                i += 1
                if i >= len(argv):
                    raise Usage("The option %s needs a value." % name)
                opts[name] = argv[i]
        elif token in flags:
            opts[token] = True
        elif token.startswith("--"):
            raise Usage("Unknown option %s." % name)
        else:
            pos.append(token)
        i += 1
    return pos, opts


def settings_dir(opts: dict) -> None:
    given = opts.get("--settings-dir")
    if given is None:
        return
    if given == "":
        given = tempfile.mkdtemp(prefix="formdepth-cli-")
    os.environ["FORMDEPTH_DATA_DIR"] = given


def params_of(words: list) -> dict:
    if not words:
        return {}
    if len(words) == 1 and words[0].lstrip().startswith("{"):
        try:
            value = json.loads(words[0])
        except ValueError as exc:
            raise Usage("PARAMS is not JSON: %s." % exc)
        if not isinstance(value, dict):
            raise Usage("PARAMS is a JSON object.")
        return value
    found = {}
    for word in words:
        key, eq, raw = word.partition("=")
        if not eq or not key:
            raise Usage("Write each parameter as key=value, or give one JSON object.")
        try:
            found[key] = json.loads(raw)
        except ValueError:
            found[key] = raw
    return found


CLI_AGENT = "the formdepth command line"


def call(url: str, tool: str, args: dict) -> dict:
    from app.automation import mcp, stdio

    text = json.dumps({"jsonrpc": "2.0", "id": 1, "method": "tools/call", "params": {"name": tool, "arguments": args}})
    body, ok = stdio.forward(url, stdio.agent_key(), text, mcp.LEGACY[0], CLI_AGENT)
    if not ok:
        raise Failed("The engine stopped answering or refused the call: %s." % body)
    try:
        reply = json.loads(body or "")
    except ValueError:
        raise Failed("The engine's /mcp answered something that is not JSON.")
    if not isinstance(reply, dict) or "error" in reply:
        message = (reply.get("error") or {}).get("message") if isinstance(reply, dict) else None
        raise Failed(str(message or "The engine refused the call."))
    result = reply.get("result") or {}
    data = result.get("structuredContent")
    if result.get("isError"):
        raise Failed(str((data or {}).get("error") or "The engine refused the call."))
    return data if isinstance(data, dict) else {}


def engine() -> str | None:
    from app.automation import stdio

    url = stdio.running_engine()
    if not url:
        return None
    try:
        found = stdio.same_folder(url)
    except stdio.OtherFolder as exc:
        raise Failed(str(exc))
    if found and found.get("restart"):
        err(stdio.RESTART)
    return url


def cmd_commands(pos: list, opts: dict) -> dict:
    if len(pos) > 1:
        raise Usage("commands takes at most one filter.")
    from app.cmd import registry

    items = registry.catalogue()
    word = pos[0].lower() if pos else ""
    if word:
        items = [i for i in items if word in i["name"].lower() or word in i["title"].lower() or word in i["summary"].lower()]
    return {"commands": items}


def cmd_run(pos: list, opts: dict) -> dict:
    if not pos:
        raise Usage("run needs a command name.")
    name, params = pos[0], params_of(pos[1:])
    from app.cmd import registry, runner

    entry = registry.resolve(name)
    if entry is not None and entry.window_only:
        raise Failed(entry.window_only_refusal())
    url = engine()
    if url:
        return call(url, "formdepth_execute", {"command": name, "params": params})

    try:
        answer = runner.run(name, params)
    except (LookupError, registry.CommandError) as exc:
        raise Failed(str(exc))
    if entry is not None and entry.name == "model.download" and answer["result"].get("status") == "downloading":
        from app.models import catalogue, download, store

        model = catalogue.find(params.get("id", ""))
        err("downloading %s (%d MB) from %s; Ctrl+C keeps what arrived for next time" % (model.title, model.size >> 20, model.repo))
        download.wait(model.id)
        if not store.installed(model):
            raise Failed("%s did not finish downloading; run the same command again to continue." % model.title)
        answer["result"] = {"id": model.id, "status": "installed", "folder": str(store.folder(model))}
    return answer


def cmd_doc(pos: list, opts: dict) -> dict:
    if pos:
        raise Usage("doc takes no arguments.")
    url = engine()
    if url:
        return call(url, "formdepth_get_doc", {})
    from app.doc.document import document

    return document().snapshot()


def steps_of(pos: list) -> int:
    if len(pos) > 1:
        raise Usage("Give at most one step count.")
    try:
        steps = int(pos[0]) if pos else 1
    except ValueError:
        raise Usage("The step count is a whole number.")
    if not 1 <= steps <= 200:
        raise Usage("The step count is between 1 and 200.")
    return steps


def history(kind: str):
    def handler(pos: list, opts: dict) -> dict:
        steps = steps_of(pos)
        url = engine()
        if url:
            return call(url, "formdepth_" + kind, {"steps": steps})
        from app.cmd import runner

        return getattr(runner, kind)(steps)

    return handler


def cmd_mcp(pos: list, opts: dict) -> int:
    if pos:
        raise Usage("mcp takes no positional arguments.")
    from app.automation import stdio

    connect = opts.get("--connect")
    if connect is not None and opts.get("--headless"):
        raise Usage("--connect and --headless cannot be used together.")
    if connect is not None:
        if not connect:
            raise Usage("--connect needs HOST:PORT or auto; it never falls back to headless.")
        try:
            stdio.engine_url(connect)
        except RuntimeError as exc:
            raise Usage(str(exc))
        return stdio.serve_bridge(connect)
    if not opts.get("--headless") and engine():
        return stdio.serve_bridge()
    return stdio.serve_headless()


def cmd_depth(pos: list, opts: dict) -> dict:
    if not pos or pos[0] != "run" or len(pos) < 2:
        raise Usage("depth run PICTURE... --model ID [--size N] [--formats png16,tiff32] [--colour-map NAME] [--out DIR] [--far-white]")
    from pathlib import Path

    from app.depth import jobs, service, writers
    from app.depth.normalise import FlatMap

    model = opts.get("--model") or "dav2-small"
    formats = [w.strip() for w in (opts.get("--formats") or ",".join(jobs.DEFAULT_FORMATS)).split(",") if w.strip()]
    unknown = [f for f in formats if f not in writers.FORMATS]
    if unknown:
        raise Usage("--formats takes %s, not %s." % (", ".join(writers.FORMATS), ", ".join(unknown)))
    raw_size = opts.get("--size") or "0"
    if not raw_size.isdigit():
        raise Usage("--size is a whole number, not %s." % raw_size)
    base = Path(os.environ.get("FORMDEPTH_CALLER_DIR") or os.getcwd())
    folder = Path(opts["--out"]).expanduser() if opts.get("--out") else None
    made = []
    for word in pos[1:]:
        picture = Path(word).expanduser()
        picture = picture if picture.is_absolute() else base / picture
        target = folder if folder is not None else picture.parent
        target = target if target.is_absolute() else base / target
        try:
            result = service.estimate(model, picture, int(raw_size) or None)
            written = service.write_all(result, target, picture.stem, formats, opts.get("--colour-map") or "", not opts.get("--far-white"), keep_raw=False)
        except (service.Refused, FlatMap, ValueError) as exc:
            raise Failed("%s: %s" % (picture.name, exc))
        written.update({"picture": str(picture), "model": model})
        made.append(written)
    return {"ok": True, "results": made}


def cmd_view(pos: list, opts: dict) -> dict:
    if len(pos) != 1:
        raise Usage("view ITEM [--kind picture|depth|colour|normals|mask|overlay] [--result ID] [--mask ID] [--frame N] [--side N] [--out FILE]")
    from pathlib import Path

    from app.automation import views
    from app.project.store import ProjectError

    numbers = {}
    for key in ("--frame", "--side"):
        if opts.get(key) is not None:
            if not str(opts[key]).isdigit():
                raise Usage("%s is a whole number, not %s." % (key, opts[key]))
            numbers[key] = int(opts[key])
    try:
        data, mime, about = views.render(pos[0], opts.get("--kind") or "depth", opts.get("--result") or "", opts.get("--mask") or "", numbers.get("--frame"), numbers.get("--side", views.LONG_SIDE))
    except (views.ViewError, ProjectError) as exc:
        raise Failed(str(exc))
    base = Path(os.environ.get("FORMDEPTH_CALLER_DIR") or os.getcwd())
    target = Path(opts.get("--out") or "%s_%s.%s" % (pos[0], about["kind"], "png" if mime == "image/png" else "jpg")).expanduser()
    target = target if target.is_absolute() else base / target
    target.write_bytes(data)
    return {"ok": True, "file": str(target), **about}


COMMANDS = {"commands": cmd_commands, "run": cmd_run, "doc": cmd_doc, "undo": history("undo"), "redo": history("redo"), "depth": cmd_depth, "view": cmd_view}
SPLITS = {
    "depth": (("--settings-dir", "--model", "--size", "--formats", "--colour-map", "--out"), ("--compact", "--far-white")),
    "view": (("--settings-dir", "--kind", "--result", "--mask", "--frame", "--side", "--out"), ("--compact",)),
}


def main(argv: list) -> int:
    if argv and argv[0] == "cli":
        argv = argv[1:] or ["help"]
    if not argv or argv[0] in ("--help", "-h", "help"):
        sys.stdout.write(HELP)
        return EXIT_OK if argv else EXIT_USAGE
    if argv[0] == "--version":
        from app import __version__

        out({"app": "formdepth", "version": __version__}, True)
        return EXIT_OK
    name = argv[0]
    if name != "mcp" and name not in COMMANDS:
        err("Unknown command %s. Run formdepth-engine --help." % name)
        return EXIT_USAGE
    try:
        pos, opts = split(argv[1:], *SPLITS.get(name, ()))
        settings_dir(opts)
        if name == "mcp":
            return cmd_mcp(pos, opts)
        out(COMMANDS[name](pos, opts), bool(opts.get("--compact")))
        return EXIT_OK
    except Usage as exc:
        err("formdepth-engine %s: %s" % (name, exc))
        return EXIT_USAGE
    except (Failed, RuntimeError) as exc:
        if name == "mcp":
            err(str(exc))
        else:
            out({"ok": False, "error": str(exc)}, True)
        return EXIT_FAILED
    except KeyboardInterrupt:
        return 130
