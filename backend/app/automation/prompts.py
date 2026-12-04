PROMPTS = {
    "picture_to_blender": {
        "title": "Picture to Blender",
        "description": "Add a picture, make its depth, and send it to Blender as a displaced plane, mesh or points with a matched camera.",
        "arguments": [
            {"name": "path", "description": "The picture's full path on this computer.", "required": True},
            {"name": "what", "description": "plane, mesh or points. Default plane.", "required": False},
        ],
        "text": (
            "Using FormDepth's MCP tools only: call formdepth_status, then formdepth_project_add with path {path} "
            "(skip it if formdepth_project_list already has that picture). Make its depth with formdepth_depth_run, choosing a "
            "model that formdepth_model_list shows as installed (prefer a MoGe-2 model for metres and a camera, else dav2-small), and "
            "follow formdepth_depth_status until it is done. Look at the map with formdepth_view and say in one line whether it looks right. "
            "Then send it with formdepth_bridge_send_blender as {what}, and tell me to press Import Latest in Blender's FormDepth tab "
            "(or that Live will bring it). The person is asked in FormDepth's window before each change; if they decline, stop and say so."
        ),
    },
    "mask_subject": {
        "title": "Mask the subject",
        "description": "Cut out the main subject of a project picture with SAM 2.1 and check the mask.",
        "arguments": [
            {"name": "item", "description": "The picture's item id from formdepth_project_list.", "required": True},
            {"name": "subject", "description": "What to cut out, in words. Default the main subject.", "required": False},
        ],
        "text": (
            "Using FormDepth's MCP tools only: look at item {item} with formdepth_view kind picture, find {subject} and place one or two "
            "points on it in the picture's own pixels (scale from the view's width and height to sourceWidth and sourceHeight). Make "
            "the mask with formdepth_mask_make, then check it with formdepth_view kind overlay. If it took too much or too little, add a "
            "point to leave out or to keep and use formdepth_mask_redo, at most three times. Report the mask's id, score and area."
        ),
    },
    "check_depth": {
        "title": "Check a depth map",
        "description": "Look at a depth result and its camera and say whether it is fit to send on.",
        "arguments": [
            {"name": "item", "description": "The item id.", "required": True},
            {"name": "result", "description": "The result id (model@size).", "required": True},
        ],
        "text": (
            "Using FormDepth's MCP tools only and changing nothing: show item {item}'s picture and its depth result {result} with "
            "formdepth_view, read its camera with formdepth_depth_camera, and say in three lines whether near is near, whether edges "
            "follow the picture, and whether the camera came from the model, the picture or a guess."
        ),
    },
}
DEFAULTS = {"what": "plane", "subject": "the main subject"}


def listing() -> list[dict]:
    return [{"name": name, "title": p["title"], "description": p["description"], "arguments": p["arguments"]} for name, p in PROMPTS.items()]


def get(name: str, args: dict) -> dict | None:
    found = PROMPTS.get(name)
    if found is None:
        return None
    given = {a["name"]: str(args.get(a["name"]) or DEFAULTS.get(a["name"], "")) for a in found["arguments"]}
    missing = [a["name"] for a in found["arguments"] if a["required"] and not given[a["name"]]]
    if missing:
        raise ValueError("The prompt %s needs %s." % (name, ", ".join(missing)))
    text = found["text"]
    for key, value in given.items():
        text = text.replace("{%s}" % key, value)
    return {"description": found["description"], "messages": [{"role": "user", "content": {"type": "text", "text": text}}]}
