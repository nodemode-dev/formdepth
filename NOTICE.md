# Notices

FormDepth
Copyright 2026 NodeAgentc, Inc.
https://github.com/nodemode-dev/formdepth

This product is licensed under the Apache License 2.0 (see `LICENSE`).

## Third-party works

Every dependency, binary, font or asset gets a row here before it lands, with its licence and where it is used.

### Adapted from the Form family

FormDepth was made from FormAnything's app template, which is FormCAD's skeleton with everything about drafting and modelling taken out. Every file it adapts comes from an Apache-2.0 family app.

| Work | Licence | Where |
| --- | --- | --- |
| FormCAD 0.31.0 (nodemode-dev/formCAD): the launcher, the setup scripts and their batch twins, the agents kit (`setup/agents.py`), the check workflow, the engine's entry, core layout and command registry, the root documents | Apache-2.0, Copyright 2026 NodeAgentc, Inc. | `formdepth`, `formdepth.bat`, `formdepth_oc_install`, `build_app`, `setup/`, `.github/workflows/ci.yml`, `backend/`, the root `.md` files |
| FormVis (nodemode-dev/formvis): the design tokens, theme boot, shell, splash and window state | Apache-2.0, Copyright 2026 NodeAgentc, Inc. | `frontend/`, `src-tauri/` |
| The family's shared agent dock module, copied unchanged and listed file by file in its `MANIFEST.json` | Apache-2.0, Copyright 2026 NodeAgentc, Inc. | `frontend/src/dock/` |
| FormDeck (nodemode-dev/formdeck, `main` at 4b30451): the sixteen theme profiles, the accent swatches and the pre-paint theme boot; the home page's side panel, drop zone, sections and cards; the Preferences dialog with its floating section rail, the wire and port, the scroll spy and folding sections. Adapted as new files under FormDepth's names | Apache-2.0, Copyright 2026 NodeAgentc, Inc. | `frontend/src/ui/theme-profiles.ts`, `frontend/index.html`, `frontend/src/ui/home.ts`, `frontend/src/styles/home.css`, `frontend/src/ui/preferences.ts`, `frontend/src/styles/prefs.css` |
| FormLit (nodemode-dev/formlit, `main` at d669c8d): the slider (label, typed value, track with a fill from zero, fine drag with Shift, double-click to reset) and the collapsible, reorderable panel section of its Develop module, with their styles. Adapted as new files under FormDepth's names and tokens | Apache-2.0, Copyright 2026 NodeAgentc, Inc. | `frontend/src/ui/slider.ts`, `frontend/src/ui/panel.ts`, `frontend/src/styles/studio.css` |
| FormVFX (nodemode-dev/formVFX, `main` at 59ec923): the timecode and typed-time parsing of its `engine/time.ts`, rewritten to count frames, and the look of its timeline ruler (work-area bar, cached-frame marks, ticks with timecode labels, the playhead flag). Adapted as new files under FormDepth's names and tokens | Apache-2.0, Copyright 2026 NodeAgentc, Inc. | `frontend/src/ui/timecode.ts`, `frontend/src/ui/video-timeline.ts` |
| FormVis (nodemode-dev/formvis, `main` at 533884d): how its Object Selection feeds SAM 2.1's ONNX export (a 1024 square in ImageNet mean and deviation, points and a box scaled to it, a box alone with label -1, the best of three proposals, Core ML left out), and its choice of tiny by default and base-plus from 12 GB of memory. Rewritten for FormDepth's models | Apache-2.0, Copyright 2026 NodeAgentc, Inc. | `backend/app/masks/onnx_sam.py` |
| FormVis 2.8.3 and 2.8.4 (nodemode-dev/formvis): the menu's cap under the bar and its more-below hint, as written up in FORM-MENU-OVERLAP-FIX 1.2.0 | Apache-2.0, Copyright 2026 NodeAgentc, Inc. | `frontend/src/ui/menu.ts`, `frontend/src/styles/menu.css` |
| FormAnything's app template 0.1.0 (the `kit/template` folder of nodemode-dev/formanything at 0.9.0), copied and renamed by its `kit/tools/formapp.py new` | Apache-2.0, Copyright 2026 NodeAgentc, Inc. | the whole first commit |

### Vendored model code

Source files copied unchanged, each folder with its own licence file beside it.

| Work | Licence | Where |
| --- | --- | --- |
| Depth Anything 3 0.1.1 (ByteDance-Seed/Depth-Anything-3, the `depth_anything_3` wheel on PyPI): the network definitions, their configs, the input and output processing and the small helpers they import; nothing else of the package (its command line, Gradio app, benchmarks, services and Gaussian rendering are left out, and so are its dependencies `evo` (GPL-3.0), open3d, gsplat and gradio) | Apache-2.0, Copyright (c) 2025 ByteDance Ltd. and/or its affiliates | `backend/vendor/depth_anything_3/` |
| Depth Anything V2 (DepthAnything/Depth-Anything-V2, `main` at a561b84): the `depth_anything_v2` folder, the DPT head and the DINOv2 backbone it carries. The code is Apache-2.0; the weights of its Base and Large models are not, and are never bundled | Apache-2.0; the DINOv2 files Copyright (c) Meta Platforms, Inc. and affiliates | `backend/vendor/depth_anything_v2/` |
| Video Depth Anything (DepthAnything/Video-Depth-Anything, `main` at 4f5ae23): the `video_depth_anything` folder without its streaming model, and `utils/util.py`, copied unchanged in the repository's own layout. Its `easydict` import is met by FormDepth's own four-line stand-in (`backend/app/video/shims/easydict.py`), so the LGPL-3.0 easydict package is not installed | Apache-2.0; the DINOv2 files Copyright (c) Meta Platforms, Inc. and affiliates | `backend/vendor/video_depth_anything_repo/` |
| MoGe (microsoft/MoGe, `main` at 74fbce0): the MoGe-2 network (`moge/model/v2.py`), its modules and the DINOv2 backbone it carries, and the geometry helpers its inference calls, copied unchanged in the repository's own layout; MoGe-1 and MoGe-3 (with FlexGEMM's sparse kernels), training, evaluation, the app and the command line are left out. Its `utils3d` and `huggingface_hub` imports are met by FormDepth's own stand-ins (`backend/app/geometry/shims/`), so neither package is installed | MIT, Copyright (c) Microsoft Corporation; the DINOv2 files Copyright (c) Meta Platforms, Inc. and affiliates | `backend/vendor/moge_repo/` |
| SAM 2 (facebookresearch/sam2, `main` at 2b90b9f): the `sam2` package's builder, image and video predictors, `modeling/`, `utils/` and the four SAM 2.1 configs, copied unchanged; its CUDA extension, training code, automatic mask generator, benchmark and SAM 2.0 configs are left out | Apache-2.0, Copyright (c) Meta Platforms, Inc. and affiliates | `backend/vendor/sam2/` |

### Model weights

FormDepth distributes no model weights. A model the person chooses is downloaded from its publisher's Hugging Face repository at that moment, under the publisher's own licence, which the window shows before the download. Each model gets a row here, with its source, licence and whether it is free to use or the person's choice, before it enters the catalogue. Each is pinned to one revision and every file to its size and SHA-256, in `backend/app/models/catalogue.py`.

| Model | Source (Hugging Face, pinned revision) | Licence | In FormDepth |
| --- | --- | --- | --- |
| Depth Anything V2 Small (ONNX export) | onnx-community/depth-anything-v2-small at 4472b73 | Apache-2.0 | free to use |
| Depth Anything V2 Base | depth-anything/Depth-Anything-V2-Base at a4e71a6 | CC BY-NC 4.0 | your choice |
| Depth Anything V2 Large | depth-anything/Depth-Anything-V2-Large at cbbb86a | CC BY-NC 4.0 | your choice |
| Depth Anything 3 Small | depth-anything/DA3-SMALL at e08cab6 | Apache-2.0 | free to use |
| Depth Anything 3 Base | depth-anything/DA3-BASE at f4a6c9b | Apache-2.0 | free to use |
| Depth Anything 3 Large 1.1 | depth-anything/DA3-LARGE-1.1 at 0e109ae | Apache-2.0, as its model card and metadata declare at this revision (the publisher's GitHub table says CC BY-NC 4.0) | free to use |
| Depth Anything 3 Mono Large | depth-anything/DA3MONO-LARGE at f465978 | Apache-2.0 | free to use |
| Depth Anything 3 Metric Large | depth-anything/DA3METRIC-LARGE at 4010e39 | Apache-2.0 | free to use |
| Depth Anything 3 Giant 1.1 | depth-anything/DA3-GIANT-1.1 at 72ee9f8 | CC BY-NC 4.0 | your choice |
| Depth Anything 3 Nested Giant Large 1.1 | depth-anything/DA3NESTED-GIANT-LARGE-1.1 at b2359bd | CC BY-NC 4.0 | your choice |
| Video Depth Anything Small | depth-anything/Video-Depth-Anything-Small at 2568753 | Apache-2.0 (the Base and Large models are CC BY-NC 4.0 and not in the catalogue) | free to use |
| MoGe-2 Small (ViT-S, normals) | Ruicheng/moge-2-vits-normal at 26b477f | MIT | free to use |
| MoGe-2 Base (ViT-B, normals) | Ruicheng/moge-2-vitb-normal at ca5f0e0 | MIT | free to use |
| MoGe-2 Large (ViT-L, normals) | Ruicheng/moge-2-vitl-normal at cb0e8bb | MIT | free to use |
| SAM 2.1 Tiny (ONNX export) | onnx-community/sam2.1-hiera-tiny-ONNX at 814a066 | Apache-2.0, Meta's licence for SAM 2.1 (the export repository declares none of its own) | free to use |
| SAM 2.1 Base Plus (ONNX export) | onnx-community/sam2.1-hiera-base-plus-ONNX at bab1859 | Apache-2.0, as above | free to use |
| SAM 2.1 Tiny (checkpoint, for video) | facebook/sam2.1-hiera-tiny at de431c4 | Apache-2.0 | free to use |
| SAM 2.1 Base Plus (checkpoint, for video) | facebook/sam2.1-hiera-base-plus at b732075 | Apache-2.0 | free to use |

### Window (frontend)

| Work | Licence | Where |
| --- | --- | --- |
| @fontsource/inter 5.3.0, @fontsource/jetbrains-mono 5.3.0 | OFL-1.1 (fonts), MIT (package) | `frontend/package.json` |
| @tauri-apps/api 2.12.5 | Apache-2.0 OR MIT | `frontend/package.json` |
| @xterm/xterm 6.0.0, @xterm/addon-fit 0.11.0 | MIT, Copyright (c) 2017-2019 The xterm.js authors and others; the agent dock's terminal, loaded only when a tab opens | `frontend/package.json` |
| three 0.187.0 (three.js, with its `examples/jsm` OrbitControls) | MIT, Copyright (c) 2010-2026 three.js authors; the 3D module's viewer, loaded only when the module is first shown. Its type package @types/three 0.187.0 (MIT) and what that pulls in (@tweenjs/tween.js, @types/stats.js, @types/webxr, fflate, meshoptimizer: MIT; @dimforge/rapier3d-compat: Apache-2.0) are compile-time only and never shipped | `frontend/package.json` |
| onnxruntime-web 1.31.1, with onnxruntime-common 1.31.1, long 5.3.2, platform 1.3.6, protobufjs 7.6.6 and its @protobufjs helpers, flatbuffers 25.9.23 and guid-typescript 1.0.9 | MIT (onnxruntime-web, onnxruntime-common, platform), Apache-2.0 (long, flatbuffers), BSD-3-Clause (protobufjs and @protobufjs), ISC (guid-typescript); Copyright (c) Microsoft Corporation for ONNX Runtime. Runs FormDepth's ONNX models in the window in FormDepth for Android only, loaded only there; its WebAssembly file is in every build's window folder but never loaded on a computer | `frontend/package.json`, `frontend/src/ui/infer.ts` |
| @tauri-apps/cli 2.12.5, typescript 7.0.2, vite 8.3.5 | Apache-2.0 OR MIT, Apache-2.0, MIT | build tools, not shipped |

### Engine (backend)

| Work | Licence | Where |
| --- | --- | --- |
| fastapi 0.141.1 (with starlette and pydantic) | MIT (fastapi, pydantic), BSD-3-Clause (starlette) | `backend/requirements.txt` |
| uvicorn 0.53.0 with its standard extra (uvloop, httptools, watchfiles, websockets, python-dotenv, PyYAML) | BSD-3-Clause (uvicorn, websockets, python-dotenv), MIT OR Apache-2.0 (uvloop), MIT (httptools, watchfiles, PyYAML) | `backend/requirements.txt` |
| pytest 9.2.0 and httpx 0.29.0 (with httpcore, iniconfig, pluggy, packaging), for the check workflow's tests only, never in a build | MIT (pytest, iniconfig, pluggy); BSD-3-Clause (httpx, httpcore); Apache-2.0 OR BSD-2-Clause (packaging) | `backend/requirements-dev.txt` |
| ptyprocess 0.7.0 | ISC; pure Python, the agent dock's pseudo-terminals on macOS and Linux | `backend/requirements.txt` (macOS and Linux only) |
| pywinpty 3.0.5 | MIT; the agent dock's pseudo-terminals on Windows | `backend/requirements.txt` (Windows only) |
| keyring 25.7.0 (with jaraco.classes, jaraco.functools, jaraco.context, more-itertools; SecretStorage and jeepney on Linux, pywin32-ctypes on Windows) | MIT (keyring, the jaraco packages, more-itertools, jeepney), BSD-3-Clause (SecretStorage, pywin32-ctypes); provider keys in the system keychain | `backend/requirements.txt`, `backend/app/core/form_secrets.py` |
| cryptography 51.0.1 (with cffi and pycparser) | Apache-2.0 OR BSD-3-Clause (cryptography, pycparser BSD-3-Clause, cffi MIT); the shared key store's AES-GCM file where no keychain answers | `backend/requirements.txt`, `backend/app/core/form_secrets.py` |
| The family's shared key store `form_secrets.py`, copied unchanged | Apache-2.0, Copyright 2026 NodeAgentc, Inc. | `backend/app/core/form_secrets.py` |
| numpy 2.5.3, pillow 13.0.0, opencv-python-headless 5.0.0.93, matplotlib 3.11.2, onnxruntime 1.31.0 | BSD-3-Clause, MIT-CMU (HPND), Apache-2.0 (its Linux and Windows wheels carry FFmpeg as separate LGPL-2.1 libraries; the macOS release builds OpenCV from source without FFmpeg), Matplotlib License (PSF-based), MIT | `backend/requirements-ml.txt`: in a checkout installed by `install-ml`; in every desktop release, inside the frozen engine (`install-desktop` installs it before the freeze) |
| torch, torchvision, einops 0.8.2, addict 2.4.0, omegaconf 2.3.0 (with PyYAML), antlr4-python3-runtime 4.9.3, hydra-core 1.3.2, iopath 0.1.10 (with portalocker), safetensors 0.8.0, imageio 2.38.2, tqdm 4.70.1 | BSD-3-Clause, BSD-3-Clause, MIT, MIT, BSD-3-Clause (MIT), BSD-3-Clause, MIT, MIT (BSD-3-Clause), Apache-2.0, BSD-2-Clause, MPL-2.0 AND MIT (installed unedited) | `backend/requirements-torch.txt`, never in a release: installed by `install-ml --torch` in a checkout, or by the person's Install PyTorch (`runtime.install`) into the runtime folder in their data; the release carries only the list and its pins |
| FFmpeg and FFprobe | LGPL-2.1-or-later or GPL-2.0-or-later, by how the person's copy was built | not bundled and not linked: run as separate programs the person installs, found by `backend/app/video/ffmpeg.py` |
| PyInstaller 6.22.3 | GPL-2.0-or-later with the bootloader exception | build tool only; the exception covers the bootloader inside the frozen engine |

### Desktop shell

| Work | Licence | Where |
| --- | --- | --- |
| tauri 2, tauri-plugin-shell, tauri-plugin-dialog, tauri-plugin-single-instance, regex, serde, serde_json | MIT OR Apache-2.0 | `src-tauri/Cargo.toml`, exact versions in `src-tauri/Cargo.lock` |
| tauri-build 2 | MIT OR Apache-2.0; build tool only, run by `src-tauri/build.rs` | `src-tauri/Cargo.toml` (`build-dependencies`), exact version in `src-tauri/Cargo.lock` |
| windows-sys 0.61.2 (Windows) | MIT OR Apache-2.0 | `src-tauri/Cargo.toml` |
| objc2, objc2-app-kit (macOS) | MIT OR Apache-2.0 OR Zlib | `src-tauri/Cargo.toml` |

### Android app

The APK carries its own `THIRD-PARTY-NOTICES.txt`, written by `setup/notices_android.py` on every build from what is installed into it. It carries no model weights: Depth Anything V2 Small and SAM 2.1 are downloaded from their publishers when the person asks, as on a computer, and run in the window with onnxruntime-web.

| Work | Licence | Where |
| --- | --- | --- |
| Chaquopy 17.2.0 and the CPython 3.13 runtime it embeds, with OpenSSL 3, SQLite 3, bzip2 1.0.8 and xz 5.4.6 | MIT (Chaquopy), PSF-2.0 (Python), Apache-2.0 (OpenSSL), public domain (SQLite), bzip2-1.0.6, 0BSD and public domain (xz) | `android/`, texts in `setup/licence_texts/android/` |
| AndroidX AppCompat 1.7.1, Activity 1.10.1 and WebKit 1.14.0; the Kotlin 2.2.21 standard library | Apache-2.0 | `android/app/build.gradle.kts` |
| numpy 1.26.2 from Chaquopy's repository, with chaquopy-openblas, chaquopy-libgfortran and chaquopy-libcxx as separate shared libraries | BSD-3-Clause (numpy, OpenBLAS), GPL-3.0 with the GCC Runtime Library Exception (libgfortran), Apache-2.0 WITH LLVM-exception (libc++) | `backend/requirements_android.txt` |
| Pillow 11.0.0 from Chaquopy's repository, with its image libraries (libjpeg, libpng, libwebp, libtiff, freetype as Chaquopy builds them) | MIT-CMU (HPND) for Pillow; each library's own permissive licence, listed in the APK's notices | `backend/requirements_android.txt` |
| matplotlib 3.8.4, contourpy 1.0.7 and kiwisolver 1.4.7 from Chaquopy's repository, with cycler, fonttools, pyparsing, python-dateutil and six | Matplotlib License (PSF-based), BSD-3-Clause (contourpy, kiwisolver, cycler), MIT (fonttools, pyparsing, six), Apache-2.0 OR BSD-3-Clause (python-dateutil) | `backend/requirements_android.txt` |
| FormDepth's own stand-in for the OpenCV calls of its picture paths (`backend/app/android/shims/cv2.py`), written on numpy and Pillow; OpenCV itself is not in the APK | Apache-2.0, Copyright 2026 NodeAgentc, Inc. | `backend/app/android/shims/` |
| cryptography 42.0.8 and cffi 1.17.1 (with chaquopy-libffi), Chaquopy's Android builds | Apache-2.0 OR BSD-3-Clause (cryptography), MIT (cffi, libffi) | `backend/requirements_android.txt` |
| pydantic-core 2.50.5, built for Android by `setup/android_wheels.py`; wsproto 1.2.0 and the engine's other pure Python packages | MIT | `backend/requirements_android.txt` |
| The family's shared Android files `Termux.kt`, `EngineProvider.kt` and `SecretKey.kt`, copied unchanged but for the package line | Apache-2.0, Copyright 2026 NodeAgentc, Inc. | `android/app/src/main/java/ai/nodemode/formdepth/` |
| Builders adapted from FormCAD and FormBlocks: `setup/android_wheels.py`, `setup/notices_android.py`, and the Android shell's layout from FormPDF's | Apache-2.0, Copyright 2026 NodeAgentc, Inc. | `setup/`, `android/` |
