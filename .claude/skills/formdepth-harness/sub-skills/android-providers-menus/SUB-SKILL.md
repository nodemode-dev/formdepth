---
name: android-providers-menus
description: Works on FormDepth for Android, the language model providers and the Assistant, the keys they use, the agent dock's programs per platform (OpenCode, Grok Build, Ollama, Termux agents) and the menu bar and titlebar on macOS, Linux, Windows and Android. Use when changing the android folder, setup/build_android, the engine's Android entry, a not_on_android refusal, Preferences, Providers, the Assistant tab, the shared key store, the dock's program list, the own titlebar, Use the Desktop's Titlebar or the macOS menu bar.
---

# Android, providers, keys, the dock's programs and menus

Load `sub-skills/laws-and-logs/SUB-SKILL.md` first. The sprint contracts these follow are summarised here; the hashout logs beside the code (`android/`, `backend/`, `frontend/`, `src-tauri/`, `setup/`) say why each piece is the way it is.

## FormDepth for Android

| Piece | Where | Rule |
| --- | --- | --- |
| Shell | `android/` (Kotlin, Chaquopy 17.2.0, Python 3.13, AGP 8.13.2, Kotlin 2.2.21, Gradle 8.14.3, Java 17) | `minSdk 34`, target and compile 35, `arm64-v8a`, application id `ai.nodemode.formdepth`. |
| Engine | `backend/formdepth_android.py` | The same FastAPI engine on a free loopback port in the app's process, data in `files/FormDepth`, resources (manual, packs, changelog) through `FORMDEPTH_RESOURCES`. `start(home, key)` answers address and window key on two lines. |
| Build | `setup/build_android [VERSION]` | Gives `release-dist/formdepth-VERSION-android-arm64.apk`; pydantic-core is built by `setup/android_wheels.py`; notices by `setup/notices_android.py`. Release key from `FORMAI_ANDROID_*`, else the debug key. |
| Shared files | `Termux.kt`, `EngineProvider.kt`, `SecretKey.kt` | Copied unchanged from the family's shared folder but for the package line. Never edit them here. No custom permission; `EngineProvider.clear()` on stop, failed start and unexpected exit. |
| Files in | `Files.bringIn` | View, Send and Send several take PNG, JPEG, WebP, BMP and TIFF from `content:` addresses only, never `file:`, with a 512 MiB cap; the window adds them with `project.add`. |

ONNX Runtime, OpenCV and PyTorch have no Android build for Python 3.13. The ONNX runners (`onnx`, `sam-onnx`) still run there: on Android their sessions are `app/depth/window_infer.Session`, which hands each run to the window (`/api/infer`, `frontend/src/ui/infer.ts`, onnxruntime-web with WebGPU or WebAssembly) while the engine keeps the pre- and post-processing and the normal save path; OpenCV's calls are answered by `app/android/shims/cv2.py`, on `sys.path` only on Android. `runtime.available(runner)` is true only for those runners; `service.check` refuses the rest with `runtime.ANDROID`, and `app/cmd/runner.py` refuses video, PyTorch installs, downloads of PyTorch models and the hand-offs before they run, every refusal starting `not_on_android:`. A new runner on Android either goes through `window_infer.Session` or stays behind the same checks; a new OpenCV call in a picture path needs the stand-in to answer it. Check on a computer with `FORMDEPTH_PLATFORM=android` or by starting `formdepth_android.start` with a 32-byte key. The APK itself is built by formcompiler, or by `setup/build_android` where the Android SDK is installed.

## Providers and the Assistant

- `backend/app/services/providers.py` keeps `providers` and `assistant` in `providers.json` in the data folder, so only `/api/providers` (window key) changes them; an agent's key cannot. Presets: OpenCode at `https://opencode.ai/inference/openai/v1` (an old `/zen/v1` entry keeps working), OpenCode Go, Anthropic, OpenAI, xAI, Google, OpenRouter, Ollama, LM Studio, and your own.
- The window's page is `frontend/src/ui/providers-page.ts` (Preferences, Providers; File, Providers...). The dock's Assistant tab is `frontend/src/ui/assistant.ts`; the engine side is `POST /api/assistant`, which runs FormDepth's MCP tools as a dock tab named Assistant. Off until turned on.

## Keys

- `backend/app/core/form_secrets.py` is the family's shared key store, copied byte for byte. Never edit it here and never write a key store of your own. `backend/app/services/keys.py` is the one door to it.
- Desktop: the system keychain first; only where none answers, an AES-GCM 0600 file in the data folder with its key in the user config folder. Android: the data key comes from the Android Keystore through `SecretKey.kt`; if it cannot be unwrapped the engine does not start. A key that does not decrypt is reported, never read as absent. Keys never go to logs, responses or a child's environment.

## The dock's programs

- Desktop: Claude Code, Codex, OpenCode, Grok Build (never Grok Bot), Cursor, Antigravity, Ollama, and the Assistant. OpenCode and Ollama are registered with the shared finder from `agent_programs.py` and offered by `dock-adapter.ts`; the shared dock module and finder are not edited.
- Android: the Assistant, Ollama by address and Termux agents (only those Termux reports, else its two setup steps). Cursor and Antigravity never appear there.

## Menu bar and titlebar

- One command list (`frontend/src/ui/commands.ts`) feeds the in-window menu bar (`MENUS` in `frontend/src/ui/menubar.ts`), the macOS menu bar, shortcuts, the command palette and, through the engine's catalogue, the Assistant. A new window command goes into `MENUS` by its id.
- Linux and Windows: FormDepth's own titlebar (mark, menus, centred name, tools, minimise, maximise or restore, close, resize edges). Linux: Use the Desktop's Titlebar (Preferences, General, or View), kept in `titlebar.json` and read by `src-tauri/src/titlebar.rs` when the window is built.
- macOS: the menus only in the global menu bar, sent with `menu_set`; no menu bar is ever drawn in the window. `data-shell` is set by the first script of `frontend/index.html` before the first paint.
- Android: no titlebar; every top-level menu stays in the menu row, which scrolls sideways when narrow.
