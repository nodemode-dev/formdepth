import os
from pathlib import Path

SUFFIX = ".unreadable"


def keep(path: Path) -> str | None:
    target = path.with_name(path.name + SUFFIX)
    number = 1
    while target.exists():
        number += 1
        target = path.with_name("%s%s-%d" % (path.name, SUFFIX, number))
    try:
        os.replace(path, target)
    except OSError:
        return None
    return target.name
