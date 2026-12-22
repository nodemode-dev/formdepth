"""Model provider keys through the family's shared store (app/core/form_secrets.py, CONTRACTS.md C5).

start() runs once when the engine starts, before any key is read. FormDepth kept no keys before 0.10.0, so there is
nothing earlier to move into the store. Status answers come from app/core/key_index.py, which never opens the keychain.
"""

from app.core import config, form_secrets, key_index

SecretsError = form_secrets.SecretsError
_started: dict = {"done": False}


def start(android_key=None) -> None:
    form_secrets.configure(config.APP_ID, config.data_dir(), android_key=android_key)
    _started["done"] = True


def ready() -> None:
    if _started["done"]:
        return
    if config.is_android():
        raise SecretsError("the app gave the engine no data key from the Android Keystore, so keys cannot be kept")
    start()


def adopt() -> None:
    ready()
    key_index.adopt()


def get(name: str) -> str | None:
    adopt()
    return key_index.get(name)


def put(name: str, value: str) -> None:
    adopt()
    if value:
        key_index.put(name, value)
    else:
        key_index.delete(name)


def summary(name: str) -> tuple[bool, str]:
    try:
        ready()
    except SecretsError:
        return False, ""
    return key_index.summary(name)


def kept() -> str:
    return "keychain" if key_index.store() == "system" else "file"
