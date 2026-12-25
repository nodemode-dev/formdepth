from app.cmd.adjust_params import PARAMS as ADJUST
from app.cmd.mask_params import PARAMS as MASK
from app.cmd.registry import CommandError, Param, command


@command(
    "video.ffmpeg",
    "Show FFmpeg",
    "Say whether FFmpeg and FFprobe were found (FormDepth never bundles them), where and which version, and the line that installs them on this system.",
    read_only=True,
)
def show_ffmpeg(doc) -> dict:
    from app.video import ffmpeg

    return ffmpeg.report()


@command(
    "video.probe",
    "Probe Video",
    "Read a video file's size, frame rate, frame count, duration and codec with FFprobe, without adding it to the project.",
    params=(Param("path", "string", "The video's path; ~ is the home folder.", True, 1024),),
    read_only=True,
)
def probe(doc, path: str) -> dict:
    from pathlib import Path

    from app.video import ffmpeg

    target = Path(path.strip()).expanduser()
    if not path.strip() or not target.is_absolute():
        raise CommandError("The video to read must be given by its full path.")
    if not target.is_file():
        raise CommandError("There is no file %s." % target)
    try:
        return ffmpeg.probe(target)
    except (ffmpeg.Missing, ValueError) as exc:
        raise CommandError(str(exc))


@command(
    "video.export",
    "Export Depth Video",
    "Write a video result out of the project: mp4 (a depth video through FFmpeg, grey or through a colour map), png16 or png8 (one numbered picture per frame) or exr (float values per frame rebuilt from the 16-bit sequence and cut to the run's range, metres for metric models), with the same adjustments depth.develop takes for every kind but exr.",
    params=(
        Param("item", "string", "The video item's id from project.list.", True, 20),
        Param("result", "string", "The video result's id (model@size).", True, 80),
        Param("folder", "string", "The folder to write into, made when missing; ~ is the home folder.", True, 1024),
        Param("kind", "string", "mp4, png16, png8 or exr. Default mp4.", False, 10),
        Param("colour_map", "string", "For mp4: a colour map from depth.colour_maps; empty for grey.", False, 40),
        *ADJUST,
        *MASK,
    ),
)
def export(doc, item: str, result: str, folder: str, kind: str = "mp4", colour_map: str = "", mask: str = "", mask_mode: str = "subject", fit: bool = False, **settings) -> dict:
    from app.depth import adjust
    from app.project.store import ProjectError
    from app.video import export as exporting
    from app.video import ffmpeg

    try:
        return exporting.export(item, result, folder, kind.strip() or "mp4", adjust.Settings.of(settings), colour_map.strip(), mask.strip(), mask_mode.strip() or "subject", fit)
    except (ValueError, ProjectError, ffmpeg.Missing, OSError) as exc:
        raise CommandError(str(exc))
