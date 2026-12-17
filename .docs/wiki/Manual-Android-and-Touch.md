# Android and Touch

FormDepth for Android runs on Android 14 or newer, on 64-bit Arm devices: tablets, Samsung DeX, Chromebooks and phones. It is the same window as on a computer, with the engine inside the app. The Android app is **in testing**: it is built and listed with each release, but has not been checked on a physical device.

## Install

1. Download `formdepth-<version>-android-arm64.apk` from FormDepth's release on formcompiler's release page ([[Getting-Started]]).
2. Open it on the device and allow the install when Android asks.
3. Start FormDepth. The first start unpacks the engine and takes a little longer.

## Layouts

| Device | Layout |
| --- | --- |
| A wide screen (at least 1024 dp) with a mouse or touchpad | the desktop layout |
| A tablet (at least 600 dp) | larger menus and buttons for touch |
| A phone | the same, narrower |

Every menu stays in the menu row on every device; swipe the row sideways when it does not fit.

## What works

- Adding pictures: **Add Pictures** opens Android's picker, or share pictures to FormDepth from another app (View, Send and Send several). Each is copied into the project, up to 512 MiB.
- Downloading Depth Anything V2 Small and SAM 2.1 Tiny or Base Plus on the Models page, as on a computer.
- Depth maps with Depth Anything V2 Small in every format, Adjust, Develop and colour maps.
- Masks with SAM 2.1, with Grow, Feather and Invert.
- Normal maps, the camera, meshes and point clouds, and the 3D view where the device offers WebGL2.
- Preferences, Providers and the Assistant.

The model runs in the window: on the device's graphics where its WebView offers WebGPU, otherwise on its processor. **Keep FormDepth open while it works.** A first run loads the model and takes longer.

## What does not work on Android

FormDepth says so in plain words when you try:

- the models that need PyTorch (Depth Anything 3, V2 Base and Large, MoGe-2, Video Depth Anything), and installing PyTorch;
- video of any kind (adding, depth, following a mask, export), since Android runs no FFmpeg for an app;
- sending to Blender, FormSculpt, FormVis and FormVFX;
- terminal tabs, Cursor and Antigravity in the dock.

## Saving your results

On Android the project and every Export stay in FormDepth's own storage inside the app. Android's save sheet (ACTION_CREATE_DOCUMENT, where you choose the folder and the name) is **not built yet** in FormDepth, so there is no way from the window to put a file in your Downloads or Drive. This is a known gap.

## Agents on Android

The agent dock has the Assistant, Ollama (type its address: another computer, or Termux on the device) and a Termux tab. Claude Code, Codex, OpenCode and Grok Build run inside Termux once you:

1. allow FormDepth to run commands in Termux (Android settings, Apps, FormDepth, Permissions), and
2. add `allow-external-apps=true` to `~/.termux/termux.properties`.

The tab lists only the programs Termux has, and otherwise shows those two steps.

## Related

[[User-Manual]] · [[Manual-Files-and-Export]] · [[Android]]
