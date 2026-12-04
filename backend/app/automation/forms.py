from app.cmd import registry

PREFIX = "formdepth_"
TYPES = {"string": str, "integer": int, "number": (int, float), "boolean": bool, "object": dict, "array": list}


def tool_name(command: str) -> str:
    return PREFIX + command.replace(".", "_").replace("-", "_")


def command_of(tool: str) -> str | None:
    if not tool.startswith(PREFIX):
        return None
    for entry in registry.commands():
        if tool_name(entry.name) == tool:
            return entry.name
    return None


def annotations(read_only: bool, destructive: bool = False, idempotent: bool = False, open_world: bool = False) -> dict:
    return {"readOnlyHint": read_only, "destructiveHint": destructive and not read_only, "idempotentHint": idempotent or read_only, "openWorldHint": open_world}


def command_tools() -> list[dict]:
    out = []
    for entry in registry.commands():
        changes = " Changes the notes; one undo step." if entry.name.startswith("note.") else " Changes the project, models or files; not an undo step."
        asked = " The person is asked in the window every time, even when agents are allowed." if entry.asks else " An outside agent waits for the person to allow it in the window."
        note = " Only reads." if entry.read_only else changes + asked
        out.append({
            "name": tool_name(entry.name),
            "title": entry.title,
            "description": entry.summary + note,
            "inputSchema": entry.schema(),
            "annotations": annotations(entry.read_only, destructive=not entry.read_only, open_world=entry.asks or (entry.name.startswith("bridge.") and entry.name != "bridge.blender_latest")),
        })
    return out


def validate(args: dict, schema: dict) -> str:
    props = schema.get("properties", {})
    for name in schema.get("required", []):
        if name not in args:
            return "Missing required argument %s." % name
    if schema.get("additionalProperties") is False:
        extra = sorted(set(args) - set(props))
        if extra:
            return "Unknown argument %s." % ", ".join(extra)
    for name, value in args.items():
        kind = (props.get(name) or {}).get("type")
        if kind is None:
            continue
        if kind != "boolean" and isinstance(value, bool) or not isinstance(value, TYPES.get(kind, object)):
            return "Argument %s must be a %s." % (name, kind)
        limit = props[name].get("maxLength")
        if limit and isinstance(value, str) and len(value) > limit:
            return "Argument %s is at most %d characters." % (name, limit)
        low = props[name].get("minimum")
        if low is not None and isinstance(value, (int, float)) and value < low:
            return "Argument %s is at least %s." % (name, low)
        high = props[name].get("maximum")
        if high is not None and isinstance(value, (int, float)) and value > high:
            return "Argument %s is at most %s." % (name, high)
    return ""
