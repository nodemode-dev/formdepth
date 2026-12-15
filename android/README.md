# FormDepth for Android

FormDepth on Android tablets, Samsung DeX, Chromebooks and other large-screen Android devices, and on phones. It is the same window and the same engine as the desktop app; the ONNX models run in the window with onnxruntime-web.

## How it works

| Part | What it is |
| --- | --- |
| Engine | `backend/` unchanged, run inside the app by Chaquopy (Python 3.13). `backend/formdepth_android.py` starts it on `127.0.0.1` at a free port, in a thread of the app's own process, with its data in the app's private `files/FormDepth`. The manual, the skill packs and the changelog are staged beside it as `formdepth_res` and found through `FORMDEPTH_RESOURCES`. |
| Window | `frontend/dist`, served by the engine and shown in an Android WebView. |
| Keys | The engine's window key goes only to pages from the engine's own address (a document-start script limited to that origin). Provider keys are sealed in `secrets.sealed` in the data folder with a data key that `SecretKey.kt` wraps with an Android Keystore key; if that key cannot be unwrapped the engine does not start and the app says why. |
| Files | Pictures handed over with View, Send or Send several are copied in from `content:` addresses only (never `file:`), at most 512 MiB each, into `FormDepth/Inbox`, and added to the project. Add Pictures opens Android's own picker. |
| Shell | `app/src/main/java/ai/nodemode/formdepth/`: `MainActivity` (the WebView, pictures shared in, the file picker, the Termux bridge), `Engine` (starts Python once per process), `Files`, and the family's shared `Termux.kt`, `EngineProvider.kt` and `SecretKey.kt`, copied unchanged but for their package line. |
| Packages | `backend/requirements_android.txt`: numpy, Pillow, matplotlib, cryptography and cffi from Chaquopy's index, pydantic-core built by `setup/android_wheels.py`, the rest pure Python. OpenCV has no build there, so `backend/app/android/shims/cv2.py`, FormDepth's own stand-in on numpy and Pillow, answers the OpenCV calls of the picture paths (resizing, reading and writing PNG, JPEG and TIFF, blurs, the edge-keeping smoothing, grow and shrink). |
| Models | ONNX Runtime has no Python build for Android, so the engine hands each ONNX run to the window (`app/depth/window_infer.py`, `/api/infer`), which runs the same model file with onnxruntime-web 1.31.1: WebGPU where the WebView offers it, else WebAssembly. The engine does everything around the run (the picture, the network's input, scaling the output back, the files) and saves through its normal path, so projects are the same as on a computer. |

## What works and what does not

- Works: downloading Depth Anything V2 Small and SAM 2.1 (Tiny and Base Plus) from the Models page, as on a computer; depth maps of pictures with Depth Anything V2 Small, in every format (16-bit PNG, float TIFF, EXR, 8-bit and colour PNG), developing and tone, normal maps and the camera; picture masks with SAM 2.1, with grow, feather and invert; meshes and point clouds (`geometry.export`) and copying results; adding pictures, the project and the library, the 3D view (WebGL2), Preferences, Providers and the Assistant. The FormDepth window must be open for a model to run.
- Not available on Android, each saying so in plain words: the PyTorch models (Depth Anything 3, V2 Base and Large, MoGe-2, Video Depth Anything) and installing PyTorch, since PyTorch has no Android build; video (adding a video, video depth, following a mask through a video, exporting video), since Android runs no FFmpeg from an app's storage and video depth is a PyTorch model; the hand-offs to Blender, FormSculpt, FormVis and FormVFX; terminal tabs, the agent programs in the dock and Chat with Claude Code.
- Rendering: the 3D view uses WebGL2, which current Android WebViews offer; without it the rest of the window still works. Model runs use WebGPU where the WebView has it, else WebAssembly on the CPU (one thread, since the page is not cross-origin isolated).

## Layouts

Before the first script runs, the app sets `window.__FORM_PLATFORM__ = {os: "android", form, keyboard}`, where form is `desktop` (at least 1024 dp wide with a mouse or touchpad), `tablet` (at least 600 dp) or `phone`, and fires `form-platform` when that changes. Desktop is the desktop layout; tablet and phone get touch-sized controls. Every top-level menu shows in the menu row on every form factor, and the row scrolls sideways when it does not fit.

## Agents

Claude Code, Codex, OpenCode and Grok Build run inside [Termux](https://termux.dev). The app needs Termux's Run commands in Termux permission and `allow-external-apps=true` in `~/.termux/termux.properties`; it lists only the agents Termux reports, and otherwise shows those two steps. Cursor and Antigravity never appear. Ollama is reached by its address, on another computer or in Termux. The Assistant uses the provider chosen in Preferences, Providers.

## Engine discovery

`EngineProvider` answers `content://ai.nodemode.formdepth.engine/engine` with the engine's address, window key and MCP path while the engine runs, only to apps signed with the same key (CONTRACTS C9). It is cleared when the engine stops, fails to start or ends unexpectedly.

## Build

```bash
setup/build_android 0.10.0
```

It needs Java 17, the Android SDK (`ANDROID_SDK_ROOT`), Node 22, Python 3.13 as `python3.13` and Rust with the `aarch64-linux-android` target; it installs NDK 28.2 unless `NDK_HOME` names one. It fetches no programs from formai-binaries. The result is `release-dist/formdepth-<version>-android-arm64.apk`, signed with the family's release key when `FORMAI_ANDROID_KEYSTORE`, `FORMAI_ANDROID_KEYSTORE_PASSWORD`, `FORMAI_ANDROID_KEY_ALIAS` and `FORMAI_ANDROID_KEY_PASSWORD` are set, and with Android's debug key otherwise.

## Requirements

Android 14 (API 34) or newer, 64-bit Arm (`arm64-v8a`), and an Android System WebView that runs start-of-document scripts.
