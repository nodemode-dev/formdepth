"""FormDepth MCP checks: granted folders, hints by command, and the clients that use the agent key.

Run from backend/: python -m pytest -q tests
"""
import os
import stat
from pathlib import Path

import pytest

from app.automation import mcp
from app.cmd import registry
from app.core import config

try:
    from app.automation import granted
except ImportError:
    granted = None

ROOT = Path(__file__).resolve().parents[2]


def tools() -> dict:
    mcp._tools_cache = None
    return {t["name"]: t for t in mcp.tool_list()}


def hints(command: str) -> dict:
    return tools()["formdepth_" + command.replace(".", "_")]["annotations"]


def outside_run(name: str, params: dict) -> dict:
    server = mcp.Server(mcp.HEADLESS, "test")
    return server.run_command(name, params, "formdepth_" + name.replace(".", "_"))


def refused(out: dict) -> bool:
    return out.get("isError") is True and out["structuredContent"].get("refused") is True


def test_probe_outside_the_agent_folder_is_refused(tmp_path):
    video = tmp_path / "clip.mp4"
    video.write_bytes(b"\0" * 16)
    out = outside_run("video.probe", {"path": str(video)})
    assert refused(out), out
    assert "outside the folders" in out["structuredContent"]["error"]


@pytest.mark.parametrize("path", ["clip.mp4", "~/clip.mp4", "/etc/hosts"])
def test_probe_of_relative_home_or_system_paths_is_refused(path):
    assert refused(outside_run("video.probe", {"path": path}))


def test_add_outside_the_agent_folder_is_refused(tmp_path):
    picture = tmp_path / "p.png"
    picture.write_bytes(b"\x89PNG\r\n\x1a\n")
    assert refused(outside_run("project.add", {"path": str(picture)}))


@pytest.mark.parametrize("command", ["export.result", "geometry.export", "video.export"])
def test_exports_outside_the_agent_folder_are_refused(command, tmp_path):
    target = tmp_path / "out"
    out = outside_run(command, {"item": "i1", "result": "r", "folder": str(target)})
    assert refused(out), out
    assert not target.exists()


def test_export_into_a_folder_that_holds_files_is_refused():
    folder = granted.output_folder() / "used"
    folder.mkdir(exist_ok=True)
    (folder / "keep.png").write_bytes(b"x")
    out = outside_run("export.result", {"item": "i1", "folder": str(folder)})
    assert refused(out)
    assert "never writes over" in out["structuredContent"]["error"]


def test_export_into_the_agent_folder_itself_is_refused():
    assert refused(outside_run("export.result", {"item": "i1", "folder": str(granted.output_folder())}))


def test_export_into_a_new_folder_inside_the_agent_folder_passes_the_folder_check():
    assert granted.refusal("export.result", {"item": "i1", "folder": str(granted.output_folder() / "new-one")}) is None


def test_a_link_out_of_the_agent_folder_is_refused(tmp_path):
    link = granted.output_folder() / "link-out"
    if not link.exists():
        link.symlink_to(tmp_path, target_is_directory=True)
    assert granted.refusal("export.result", {"item": "i1", "folder": str(link / "x")}) is not None


def test_formsculpt_folder_is_chosen_by_the_person_only(tmp_path):
    assert granted.refusal("bridge.send_formsculpt", {"item": "i1", "result": "r", "folder": str(tmp_path)}) is not None
    assert granted.refusal("bridge.send_formsculpt", {"item": "i1", "result": "r"}) is None


def test_agent_folder_is_private():
    mode = stat.S_IMODE(os.stat(granted.output_folder()).st_mode)
    assert mode == 0o700
    assert granted.output_folder().parent == config.data_dir()


def test_every_path_parameter_is_covered():
    names = {"path", "folder", "file", "dir", "out", "dest", "target_folder"}
    for c in registry.commands():
        for p in c.params:
            if p.name in names:
                assert c.name in granted.PATHS, (c.name, p.name)


def test_folders_tool_is_read_only_and_names_the_agent_folder():
    tool = tools()["formdepth_folders"]
    assert tool["annotations"]["readOnlyHint"] is True
    out = mcp.Server(mcp.OUTSIDE, "test").call_tool({"name": "formdepth_folders", "arguments": {}})
    assert out["structuredContent"]["output"] == str(granted.output_folder())


@pytest.mark.parametrize("command,field", [("video.probe", "path"), ("project.add", "path"), ("export.result", "folder"), ("geometry.export", "folder"), ("video.export", "folder")])
@pytest.mark.parametrize("given", ["", "   ", None, 7, ["/x"]])
def test_a_present_path_that_is_not_a_full_path_string_is_refused(command, field, given):
    assert granted.refusal(command, {"item": "i1", field: given})


def test_a_handoff_folder_given_at_all_is_refused():
    assert granted.refusal("bridge.send_formsculpt", {"item": "i1", "folder": "x"})
    assert granted.refusal("bridge.send_formsculpt", {"item": "i1"}) is None


@pytest.mark.parametrize("command,params", [
    ("video.probe", {"path": "clip.mp4"}),
    ("project.add", {"path": "p.png"}),
    ("export.result", {"item": "i1", "folder": ""}),
    ("export.result", {"item": "i1", "folder": "out"}),
    ("geometry.export", {"item": "i1", "result": "r1", "folder": "out"}),
])
def test_commands_refuse_relative_paths_for_every_caller(command, params):
    from app.cmd import runner

    try:
        out = runner.run(command, params)
        message = "" if out.get("ok") else str(out.get("error"))
    except Exception as exc:
        message = str(exc)
    assert "full path" in message


def test_adding_a_note_is_not_destructive():
    assert hints("note.add")["destructiveHint"] is False


@pytest.mark.parametrize("path", [" {out}/new-two", "{out}/../{name}/new-three", "{out}/new-four "])
def test_padded_or_dotted_paths_are_refused(path):
    out = granted.output_folder()
    given = path.format(out=out, name=out.name)
    assert granted.refusal("export.result", {"item": "i1", "folder": given})


@pytest.mark.parametrize("command", ["export.result", "geometry.export", "video.export", "project.remove", "project.clear", "model.remove", "depth.stop", "note.remove", "note.clear"])
def test_changes_undo_cannot_take_back_are_destructive(command):
    assert hints(command)["destructiveHint"] is True


@pytest.mark.parametrize("command", ["model.download", "runtime.install"])
def test_downloads_reach_the_network(command):
    assert hints(command)["openWorldHint"] is True


@pytest.mark.parametrize("command", ["bridge.send_blender", "bridge.send_formvis", "bridge.formvfx_status", "bridge.send_formsculpt"])
def test_hand_offs_to_apps_on_this_computer_are_not_open_world(command):
    assert hints(command)["openWorldHint"] is False


def test_execute_is_destructive():
    assert tools()["formdepth_execute"]["annotations"]["destructiveHint"] is True


def test_get_doc_says_the_notes_are_not_the_depth_work():
    text = tools()["formdepth_get_doc"]["description"]
    assert "formdepth_project_list" in text


def test_command_line_never_calls_window_routes():
    text = (ROOT / "backend" / "app" / "automation" / "cli.py").read_text(encoding="utf-8")
    assert "/api/" not in text
    assert "agent_key" in text


def test_blender_addon_uses_the_agent_key_on_mcp():
    text = (ROOT / "integrations" / "blender" / "formdepth_link" / "__init__.py").read_text(encoding="utf-8")
    assert "session.token" not in text and "agent.token" in text
    assert "/api/commands/run" not in text and '"/mcp"' in text


def test_dev_server_holds_no_key():
    text = (ROOT / "frontend" / "vite.config.ts").read_text(encoding="utf-8")
    assert "session.token" not in text and "agent.token" not in text
    assert "setHeader" not in text and "transformIndexHtml" not in text
