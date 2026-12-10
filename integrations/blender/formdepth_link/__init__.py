"""FormDepth Link: brings what FormDepth sends to Blender into the scene.

FormDepth's Send to Blender writes a picture and its depth (or a GLB mesh or point cloud) into its data folder and
records the send as handoff/blender/latest.json. This add-on asks FormDepth's engine for that record and builds the
scene from the files: a plane of the picture's shape displaced by the depth map, with the picture as its material and
a camera matched to the picture's field of view. It talks only to FormDepth on this computer, with the agent key
FormDepth keeps in its data folder.
"""

import json
import math
import os
import sys
import urllib.error
import urllib.parse
import urllib.request

import bpy

KEY = "formdepth_key"
STAMP = "formdepth_stamp"
OPENER = urllib.request.build_opener(urllib.request.ProxyHandler({}))
TIMEOUT = 5
GRID_SEGMENTS = 512


class Unreachable(RuntimeError):
    pass


def _prefs():
    addon = bpy.context.preferences.addons.get(__package__)
    return addon.preferences if addon is not None else None


def data_folder() -> str:
    prefs = _prefs()
    if prefs is not None and prefs.data_folder.strip():
        return bpy.path.abspath(prefs.data_folder.strip())
    home = os.path.expanduser("~")
    if sys.platform == "darwin":
        return os.path.join(home, "Library", "Application Support", "FormDepth")
    if sys.platform.startswith("win"):
        return os.path.join(os.environ.get("APPDATA") or os.path.join(home, "AppData", "Roaming"), "FormDepth")
    base = os.environ.get("XDG_DATA_HOME") or ""
    return os.path.join(base if os.path.isabs(base) else os.path.join(home, ".local", "share"), "FormDepth")


def _engine() -> tuple[str, str]:
    folder = data_folder()
    try:
        with open(os.path.join(folder, "engine.json"), encoding="utf-8") as f:
            url = (json.load(f).get("url") or "").rstrip("/")
        with open(os.path.join(folder, "agent.token"), encoding="utf-8") as f:
            token = f.read().strip()
    except (OSError, ValueError):
        raise Unreachable("FormDepth is not running (no engine.json in %s); start FormDepth, or set its data folder in the add-on's preferences" % folder)
    if not url or not token:
        raise Unreachable("FormDepth's engine record in %s has no address or key; restart FormDepth" % folder)
    if urllib.parse.urlsplit(url).hostname not in ("127.0.0.1", "localhost", "::1"):
        raise Unreachable("FormDepth's engine record in %s names an address off this computer, so the add-on does not send its key there" % folder)
    return url, token


def run(name: str, params: dict | None = None, timeout: float = TIMEOUT) -> dict:
    url, token = _engine()
    call = {"name": "formdepth_" + name.replace(".", "_"), "arguments": params or {}}
    body = json.dumps({"jsonrpc": "2.0", "id": 1, "method": "tools/call", "params": call}).encode("utf-8")
    headers = {"Content-Type": "application/json", "Accept": "application/json", "X-FormDepth-Token": token,
               "X-FormDepth-Agent": "FormDepth Link for Blender", "MCP-Protocol-Version": "2025-11-25"}
    request = urllib.request.Request(url + "/mcp", data=body, method="POST", headers=headers)
    try:
        with OPENER.open(request, timeout=timeout) as reply:
            answer = json.loads(reply.read().decode("utf-8") or "{}")
    except urllib.error.HTTPError as error:
        try:
            detail = json.loads(error.read().decode("utf-8")).get("detail")
        except ValueError:
            detail = None
        raise Unreachable(str(detail or "FormDepth refused %s (%d)" % (name, error.code)))
    except (urllib.error.URLError, OSError, ValueError) as error:
        raise Unreachable("FormDepth did not answer at %s: %s" % (url, error))
    if "error" in answer:
        raise Unreachable(str((answer.get("error") or {}).get("message") or "FormDepth refused %s" % name))
    found = (answer.get("result") or {}).get("structuredContent") or {}
    if (answer.get("result") or {}).get("isError"):
        raise Unreachable(str(found.get("error") or "FormDepth refused %s" % name))
    return found.get("result") or {}


def _image(path: str, colour: bool):
    for image in bpy.data.images:
        if bpy.path.abspath(image.filepath) == path:
            image.reload()
            return image
    image = bpy.data.images.load(path, check_existing=False)
    image.colorspace_settings.name = "sRGB" if colour else "Non-Color"
    return image


def _material(name: str, picture):
    material = bpy.data.materials.get(name) or bpy.data.materials.new(name)
    if hasattr(material, "use_nodes") and not material.use_nodes:
        material.use_nodes = True
    nodes = material.node_tree.nodes
    shader = next((n for n in nodes if n.type == "BSDF_PRINCIPLED"), None) or nodes.new("ShaderNodeBsdfPrincipled")
    texture = next((n for n in nodes if n.type == "TEX_IMAGE"), None) or nodes.new("ShaderNodeTexImage")
    texture.image = picture
    texture.extension = "EXTEND"
    material.node_tree.links.new(texture.outputs["Color"], shader.inputs["Base Color"])
    shader.inputs["Roughness"].default_value = 1.0
    return material


def _grid(name: str, aspect: float):
    import bmesh

    columns = GRID_SEGMENTS if aspect >= 1 else max(2, int(round(GRID_SEGMENTS * aspect)))
    rows = max(2, int(round(GRID_SEGMENTS / aspect))) if aspect >= 1 else GRID_SEGMENTS
    mesh = bpy.data.meshes.new(name)
    made = bmesh.new()
    made.loops.layers.uv.new("UVMap")
    bmesh.ops.create_grid(made, x_segments=columns, y_segments=rows, size=0.5, calc_uvs=True)
    for vertex in made.verts:
        vertex.co.x *= aspect
    made.to_mesh(mesh)
    made.free()
    return mesh


def _link(obj, context) -> None:
    collection = context.collection or context.scene.collection
    if obj.name not in collection.objects:
        collection.objects.link(obj)


def _camera(context, record: dict, distance: float):
    cam = record["camera"]
    name = "FormDepth camera %s" % record["key"]
    obj = bpy.data.objects.get(name)
    if obj is None:
        obj = bpy.data.objects.new(name, bpy.data.cameras.new(name))
        _link(obj, context)
    data = obj.data
    data.sensor_fit = "HORIZONTAL"
    data.sensor_width = 36.0
    data.lens = float(record["lensMm"])
    data.shift_x = 0.5 - float(cam.get("cx", 0.5))
    data.shift_y = (float(cam.get("cy", 0.5)) - 0.5) / float(record["aspect"])
    data.clip_start = 0.01
    obj.location = (0.0, -distance, 0.0)
    obj.rotation_euler = (math.pi / 2, 0.0, 0.0)
    obj[KEY] = record["key"]
    context.scene.camera = obj
    prefs = _prefs()
    if prefs is None or prefs.match_render:
        context.scene.render.resolution_x, context.scene.render.resolution_y = (int(v) for v in record["size"])
        context.scene.render.pixel_aspect_x = context.scene.render.pixel_aspect_y = 1.0
    return obj


def build_plane(context, record: dict):
    files = record["files"]
    name = "FormDepth %s %s" % (record["name"], record["result"])
    aspect = float(record["aspect"])
    picture = _image(files["picture"], True)
    height = _image(files["displace"], False)
    obj = next((o for o in bpy.data.objects if o.get(KEY) == record["key"] and o.type == "MESH"), None)
    if obj is None:
        obj = bpy.data.objects.new(name, _grid(name, aspect))
        obj.rotation_euler = (math.pi / 2, 0.0, 0.0)
        _link(obj, context)
    texture = bpy.data.textures.get(name) or bpy.data.textures.new(name, "IMAGE")
    texture.image = height
    texture.extension = "EXTEND"
    displace = obj.modifiers.get("FormDepth depth") or obj.modifiers.new("FormDepth depth", "DISPLACE")
    displace.texture = texture
    displace.texture_coords = "UV"
    displace.direction = "NORMAL"
    displace.mid_level = 0.0
    displace.strength = float(record.get("scale", 0.3))
    if not obj.data.materials:
        obj.data.materials.append(_material(name, picture))
    else:
        _material(obj.data.materials[0].name, picture)
    obj[KEY] = record["key"]
    obj[STAMP] = record["stamp"]
    distance = 0.5 / math.tan(math.radians(float(record["camera"]["fovY"])) / 2.0)
    _camera(context, record, distance)
    return obj


def _points_look(obj, name: str) -> None:
    group = bpy.data.node_groups.get("FormDepth points") or bpy.data.node_groups.new("FormDepth points", "GeometryNodeTree")
    if not group.nodes:
        group.interface.new_socket("Geometry", in_out="INPUT", socket_type="NodeSocketGeometry")
        group.interface.new_socket("Geometry", in_out="OUTPUT", socket_type="NodeSocketGeometry")
        radius = group.interface.new_socket("Radius", in_out="INPUT", socket_type="NodeSocketFloat")
        radius.default_value = 0.002
        radius.min_value = 0.0
        given = group.nodes.new("NodeGroupInput")
        points = group.nodes.new("GeometryNodeMeshToPoints")
        shade = group.nodes.new("GeometryNodeSetMaterial")
        out = group.nodes.new("NodeGroupOutput")
        group.links.new(given.outputs["Geometry"], points.inputs["Mesh"])
        group.links.new(given.outputs["Radius"], points.inputs["Radius"])
        group.links.new(points.outputs["Points"], shade.inputs["Geometry"])
        group.links.new(shade.outputs["Geometry"], out.inputs["Geometry"])
    material = bpy.data.materials.get("FormDepth points") or bpy.data.materials.new("FormDepth points")
    if hasattr(material, "use_nodes") and not material.use_nodes:
        material.use_nodes = True
    nodes = material.node_tree.nodes
    if not any(n.type == "ATTRIBUTE" for n in nodes):
        shader = next((n for n in nodes if n.type == "BSDF_PRINCIPLED"), None) or nodes.new("ShaderNodeBsdfPrincipled")
        colour = nodes.new("ShaderNodeAttribute")
        colour.attribute_name = "Color"
        material.node_tree.links.new(colour.outputs["Color"], shader.inputs["Base Color"])
        shader.inputs["Roughness"].default_value = 1.0
    group.nodes[next(i for i, n in enumerate(group.nodes) if n.type == "SET_MATERIAL")].inputs["Material"].default_value = material
    look = obj.modifiers.get("FormDepth points") or obj.modifiers.new("FormDepth points", "NODES")
    look.node_group = group
    prefs = _prefs()
    socket = next(s for s in group.interface.items_tree if getattr(s, "name", "") == "Radius" and s.in_out == "INPUT")
    radius = prefs.point_radius if prefs is not None else 0.002
    inputs = getattr(getattr(look, "properties", None), "inputs", None)
    if inputs is not None and hasattr(inputs, socket.identifier):
        getattr(inputs, socket.identifier).value = radius
    else:
        look[socket.identifier] = radius


def build_file(context, record: dict):
    what = record["what"]
    path = record["files"][what]
    name = "FormDepth %s %s %s" % (record["name"], record["result"], what)
    before = set(bpy.data.objects)
    result = bpy.ops.import_scene.gltf(filepath=path)
    if "FINISHED" not in result:
        raise Unreachable("Blender's glTF importer could not read %s" % path)
    made = [o for o in bpy.data.objects if o not in before]
    mesh_obj = next((o for o in made if o.type == "MESH"), None)
    for extra in [o for o in made if o.type == "CAMERA"]:
        bpy.data.objects.remove(extra)
    if mesh_obj is None:
        raise Unreachable("%s held no mesh" % path)
    obj = next((o for o in bpy.data.objects if o.get(KEY) == record["key"] and o.type == "MESH" and o is not mesh_obj), None)
    if obj is None:
        obj = mesh_obj
        obj.name = name
    else:
        old = obj.data
        obj.data = mesh_obj.data
        bpy.data.objects.remove(mesh_obj)
        if old.users == 0:
            bpy.data.meshes.remove(old)
    if what == "points":
        _points_look(obj, name)
    obj[KEY] = record["key"]
    obj[STAMP] = record["stamp"]
    distance = 0.0 if record.get("units") == "m" else 0.5 / math.tan(math.radians(float(record["camera"]["fovY"])) / 2.0)
    _camera(context, record, distance)
    return obj


_last = {"text": ""}
KINDS = {"plane": "plane", "mesh": "mesh", "points": "point cloud"}


def bring(context, record: dict):
    made = build_plane(context, record) if record.get("what") == "plane" else build_file(context, record)
    units = "metres" if record.get("units") == "m" else "relief"
    _last["text"] = "%s, %s as a %s (%s)" % (record.get("name", ""), record.get("result", ""), KINDS.get(record.get("what"), record.get("what")), units)
    return made


class FORMDEPTH_OT_import_latest(bpy.types.Operator):
    bl_idname = "formdepth.import_latest"
    bl_label = "Import Latest"
    bl_description = "Bring in what FormDepth sent to Blender last"
    bl_options = {"REGISTER", "UNDO"}

    def execute(self, context):
        try:
            record = run("bridge.blender_latest").get("latest")
            if not record:
                self.report({"WARNING"}, "Nothing has been sent to Blender yet: use Send to Blender in FormDepth")
                return {"CANCELLED"}
            obj = bring(context, record)
        except (Unreachable, KeyError, OSError, RuntimeError) as error:
            self.report({"ERROR"}, str(error))
            return {"CANCELLED"}
        self.report({"INFO"}, "Brought in %s" % obj.name)
        return {"FINISHED"}


_live = {"status": "", "busy": False}


def _have(record: dict) -> bool:
    return any(o.get(KEY) == record.get("key") and o.get(STAMP) == record.get("stamp") for o in bpy.data.objects)


def _live_tick():
    prefs = _prefs()
    if prefs is None or not prefs.live:
        return None
    if _live["busy"]:
        return prefs.interval
    try:
        record = run("bridge.blender_latest", timeout=2).get("latest")
        if record and not _have(record):
            _live["busy"] = True
            obj = bring(bpy.context, record)
            _live["status"] = "Brought in %s" % obj.name
        elif record:
            _live["status"] = "Up to date with FormDepth"
        else:
            _live["status"] = "Waiting for a send from FormDepth"
    except (Unreachable, KeyError, OSError, RuntimeError) as error:
        _live["status"] = str(error)
    finally:
        _live["busy"] = False
    return prefs.interval


def _set_live(self, context):
    if self.live and not bpy.app.timers.is_registered(_live_tick):
        bpy.app.timers.register(_live_tick, first_interval=0.1, persistent=True)
    elif not self.live and bpy.app.timers.is_registered(_live_tick):
        bpy.app.timers.unregister(_live_tick)
        _live["status"] = ""


_listing = {"items": [], "results": {}}


def _refresh_listing() -> None:
    snapshot = run("project.list")
    pictures = [i for i in snapshot.get("items", []) if not i.get("frames")]
    _listing["items"] = [(i["id"], i["name"], "") for i in pictures]
    _listing["results"] = {
        i["id"]: [(r["id"], r["id"], "%s, %s" % (r.get("model", ""), r.get("unit", ""))) for r in snapshot.get("results", {}).get(i["id"], []) if not r.get("video")]
        for i in pictures
    }


def _items(self, context):
    return _listing["items"] or [("", "No pictures in FormDepth's project", "")]


def _results(self, context):
    return _listing["results"].get(self.item) or [("", "No depth results for this picture", "")]


class FORMDEPTH_OT_import_item(bpy.types.Operator):
    bl_idname = "formdepth.import_item"
    bl_label = "Import Project Item"
    bl_description = "Choose a picture and one of its depth results in FormDepth's project, and bring it in"
    bl_options = {"REGISTER", "UNDO"}

    item: bpy.props.EnumProperty(name="Picture", items=_items)
    result: bpy.props.EnumProperty(name="Depth", items=_results)
    what: bpy.props.EnumProperty(name="As", items=(("plane", "Displaced plane", ""), ("mesh", "Relief mesh", ""), ("points", "Point cloud", "")), default="plane")
    metric: bpy.props.BoolProperty(name="In metres", default=True, description="For a mesh or points from a metric model, place them in metres in front of the camera")

    def invoke(self, context, event):
        try:
            _refresh_listing()
        except Unreachable as error:
            self.report({"ERROR"}, str(error))
            return {"CANCELLED"}
        return context.window_manager.invoke_props_dialog(self, width=420)

    def execute(self, context):
        if not self.item or not self.result:
            self.report({"WARNING"}, "Choose a picture with a depth result; make one in FormDepth first")
            return {"CANCELLED"}
        try:
            record = run("bridge.send_blender", {"item": self.item, "result": self.result, "what": self.what, "metric": self.metric}, timeout=600)
            obj = bring(context, record)
        except (Unreachable, KeyError, OSError, RuntimeError) as error:
            self.report({"ERROR"}, str(error))
            return {"CANCELLED"}
        self.report({"INFO"}, "Brought in %s" % obj.name)
        return {"FINISHED"}


class FormDepthPreferences(bpy.types.AddonPreferences):
    bl_idname = __package__

    data_folder: bpy.props.StringProperty(name="FormDepth data folder", default="", subtype="DIR_PATH", description="Where FormDepth keeps its data; empty uses FormDepth's default folder for this system")
    match_render: bpy.props.BoolProperty(name="Match render size", default=True, description="Set the scene's render size to the picture's, so the camera frames it as it was taken")
    point_radius: bpy.props.FloatProperty(name="Point size", default=0.002, min=0.0, soft_max=0.05, precision=4, description="The radius of each point of a point cloud, in scene units (metres for a metric send)")
    live: bpy.props.BoolProperty(name="Live", default=False, update=_set_live, description="Bring in each new send from FormDepth as it arrives, while FormDepth runs")
    interval: bpy.props.FloatProperty(name="Interval", default=1.5, min=0.5, max=30.0, unit="TIME_ABSOLUTE", description="How often Live asks FormDepth for a new send, in seconds")

    def draw(self, context):
        self.layout.prop(self, "data_folder")
        self.layout.prop(self, "match_render")
        self.layout.prop(self, "point_radius")
        self.layout.prop(self, "interval")


class FORMDEPTH_PT_panel(bpy.types.Panel):
    bl_label = "FormDepth"
    bl_space_type = "VIEW_3D"
    bl_region_type = "UI"
    bl_category = "FormDepth"

    def draw(self, context):
        column = self.layout.column(align=True)
        column.operator("formdepth.import_latest", icon="IMPORT")
        column.operator("formdepth.import_item", icon="FILE_IMAGE")
        if _last["text"]:
            self.layout.label(text="Last: " + _last["text"], icon="INFO")
        prefs = _prefs()
        if prefs is not None:
            self.layout.prop(prefs, "live", toggle=True, icon="LINKED")
            if prefs.live and _live["status"]:
                self.layout.label(text=_live["status"])


CLASSES = (FormDepthPreferences, FORMDEPTH_OT_import_latest, FORMDEPTH_OT_import_item, FORMDEPTH_PT_panel)


def register():
    for cls in CLASSES:
        bpy.utils.register_class(cls)


def unregister():
    if bpy.app.timers.is_registered(_live_tick):
        bpy.app.timers.unregister(_live_tick)
    for cls in reversed(CLASSES):
        bpy.utils.unregister_class(cls)
