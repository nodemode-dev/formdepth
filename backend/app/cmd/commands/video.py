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

    target = Path(path).expanduser()
    if not target.is_file():
        raise CommandError("There is no file %s." % target)
    try:
        return ffmpeg.probe(target)
    except (ffmpeg.Missing, ValueError) as exc:
        raise CommandError(str(exc))
