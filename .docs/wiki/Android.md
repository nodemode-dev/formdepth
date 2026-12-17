# Android

FormDepth for Android is the same window and engine as the desktop app, packed into one APK for Android 14 or later on 64-bit Arm. Chaquopy runs the engine's Python inside the app on 127.0.0.1, and an Android WebView shows the window from it. It came in v0.10.0 and is **in testing**: formcompiler's experimental Android job builds it and the release index lists `formdepth-0.10.0-android-arm64.apk`, but nobody has checked it on a physical device. `android/README.md` and `android/HASHOUT_LOG.md` are the shell's own notes.

## Layout

| Path | What lives there |
| --- | --- |
| `android/app/src/main/java/ai/nodemode/formdepth/MainActivity.kt` | the WebView, the form factor it tells the window, pictures shared in, the file picker (ACTION_OPEN_DOCUMENT), the Termux bridge |
| `android/app/src/main/java/ai/nodemode/formdepth/Engine.kt` | starts Python once per process |
| `android/app/src/main/java/ai/nodemode/formdepth/Files.kt` | copies pictures from `content:` addresses (never `file:`), at most 512 MiB each, into the inbox |
| `android/app/src/main/java/ai/nodemode/formdepth/EngineProvider.kt` | the family's provider: other Form apps signed with the same key find the engine's address, key and MCP path |
| `android/app/src/main/java/ai/nodemode/formdepth/Termux.kt`, `SecretKey.kt` | the family's Termux bridge and the Keystore-wrapped key that seals provider keys |
| `android/app/build.gradle.kts` | minSdk 34, `arm64-v8a`, signing, the Chaquopy block |
| `backend/formdepth_android.py` | the engine's Android entry: a free loopback port, data in the app's private files |
| `backend/requirements_android.txt` | the engine's packages for Android |
| `backend/app/android/shims/cv2.py` | FormDepth's own stand-in for the OpenCV calls of the picture paths |
| `backend/app/depth/window_infer.py`, `backend/app/routers/infer.py`, `frontend/src/ui/infer.ts` | ONNX runs handed to the window and run with onnxruntime-web |
| `setup/build_android`, `setup/android_wheels.py`, `setup/notices_android.py` | the build, pydantic-core for Android, the APK's notices |

## How the APK is built

```sh
setup/build_android 0.10.0
```

It needs Java 17, the Android SDK (`ANDROID_SDK_ROOT`), Node 22, Python 3.13 as `python3.13` and Rust with the `aarch64-linux-android` target; it installs NDK 28.2 unless `NDK_HOME` names one. It fetches no programs from formai-binaries. The result is `release-dist/formdepth-<version>-android-arm64.apk`, signed with the family's release key when `FORMAI_ANDROID_KEYSTORE`, `FORMAI_ANDROID_KEYSTORE_PASSWORD`, `FORMAI_ANDROID_KEY_ALIAS` and `FORMAI_ANDROID_KEY_PASSWORD` are set, and with Android's debug key otherwise.

In a release, formcompiler's `android` extra (marked experimental in `apps/formdepth.json` there) runs `setup/build_android "$FORMCOMPILER_VERSION"` on ubuntu-24.04 with Python 3.13, Java 17 and the Rust Android target. A failed experimental extra does not block the desktop release. There is no Android workflow in this repository.

## What works and what does not

| Works (as the code is written; untested on a device) | Not available on Android |
| --- | --- |
| Downloading Depth Anything V2 Small and SAM 2.1 Tiny and Base Plus | the PyTorch models and installing PyTorch (no Android build) |
| Depth maps of pictures in every format, Adjust, Develop | video of any kind (no FFmpeg from an app's storage; video depth is a PyTorch model) |
| Picture masks with Grow, Feather, Invert | the hand-offs to Blender, FormSculpt, FormVis and FormVFX |
| Normal maps, the camera, meshes and point clouds, the 3D view (WebGL2) | terminal tabs, Cursor, Antigravity, Chat with Claude Code |
| Adding pictures (picker, View, Send, Send several), the Library, Preferences, Providers, the Assistant | |

Refusals start with `not_on_android`. Model runs use WebGPU where the WebView has it, else WebAssembly on one CPU thread (the page is not cross-origin isolated). The window must stay open while a model runs.

## Saving

The family rule is that every Android save goes through ACTION_CREATE_DOCUMENT, the system save sheet. **FormDepth does not do that yet**: `MainActivity.kt` handles opening (ACTION_OPEN_DOCUMENT) and shared pictures, but has no save path. Exports write to the folder typed in the window, which on Android resolves inside the app's private files folder (`Files.home` is `filesDir`), so results stay in the app. This is a known gap to close with a download listener or bridge call that opens ACTION_CREATE_DOCUMENT.

## Layouts and agents

The app sets `window.__FORM_PLATFORM__` before the first script: `desktop` (at least 1024 dp with a mouse or touchpad), `tablet` (at least 600 dp) or `phone`. Claude Code, Codex, OpenCode and Grok Build run inside Termux once the app has Termux's Run commands permission and `allow-external-apps=true` is in `~/.termux/termux.properties`. Ollama is reached by its address. Provider keys are sealed in a file in the data folder with a data key wrapped by an Android Keystore key; if that key cannot be unwrapped the engine does not start and the app says why.

## The contract

1. `Termux.kt`, `EngineProvider.kt` and `SecretKey.kt` are the family's shared files; change only their package line.
2. Everything Android cannot run stays behind `runtime.available(runner)`, `service.check` and the runner's `not_on_android` set.
3. Copy files in from `content:` addresses only.

## Related

[[Architecture]] · [[Manual-Android-and-Touch]] · [[Releasing]] · [[Troubleshooting]]
