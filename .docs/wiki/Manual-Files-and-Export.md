# Files and Export

FormDepth keeps one project on this computer. Everything you add is copied into it, so moving or deleting the original later does not lose its maps. This page lists what FormDepth opens, what it writes and where.

## What opens

| Kind | Formats | How |
| --- | --- | --- |
| Pictures | PNG, JPEG, WebP, BMP, TIFF | File, Add Pictures or Videos (Ctrl+O, Cmd+O on a Mac), File, Add a Folder of Pictures, Home's Choose files and Open a folder, or drop them on the window |
| Videos | MP4, MOV, M4V, WebM, MKV, AVI | the same; needs FFmpeg ([[Manual-Home-and-Models]]) |

On Android, pictures come in through Add Pictures (Android's own picker) or by sharing them to FormDepth from another app. Videos do not open there.

## What is written beside each picture

Files are named after the picture, in the run's folder inside the project.

| File | Holds |
| --- | --- |
| `_depth16.png` | 16-bit greyscale, near white, from 0 to 65535 |
| `_depth32.tiff` | 32-bit float, near white, from 0 to 1 |
| `_depth8.png` | 8-bit greyscale, near white |
| `_depth_raw.exr` | the model's own numbers: metres for metric models, relative values otherwise |
| `_depth_<map>.png` | the map through the chosen colour map |
| `_alpha.png` | beside files developed through a mask: the mask as a grey matte. Masked PNG and TIFF files are 0 outside it, EXR files hold no number (NaN) there, and colour files carry it as transparency |

Developed files go into the map's developed folder, and the colour-map set into a maps folder inside it. A normal map is written beside the developed files. Masks are kept in the project beside the results.

A video's EXR frames, from Video's Export, are not the model's own numbers: they are float values rebuilt from the run's 16-bit sequence, after Steadying, and cut to the one range of the whole run (metres for metric models, relative values otherwise).

## Exports

| From | Formats | Where, at first |
| --- | --- | --- |
| Depth, Export | the shown map's files, copied | the folder you type above the button (`~` is your home folder) |
| Depth, Develop and send | 16-bit PNG, Float TIFF, EXR, 8-bit PNG, Colour PNG, the Default nineteen colour maps or all 170 | the map's developed folder |
| Video, Export | MP4 (grey or coloured), 16-bit or 8-bit PNG sequence, EXR frames | `~/Movies/FormDepth` |
| 3D, Export | GLB (with texture, normals and a camera), PLY, OBJ | `~/Documents/FormDepth` |

## Where the project lives

| System | Data folder |
| --- | --- |
| macOS | `~/Library/Application Support/FormDepth` |
| Windows | the FormDepth folder in your roaming application data (`%APPDATA%`) |
| Linux | `~/.local/share/FormDepth`, or FormDepth under `XDG_DATA_HOME` when that is set |
| A portable copy | a FormDepthData folder beside the program, when a `portable` file sits beside it |

`FORMDEPTH_DATA_DIR` moves it anywhere. The hand-off folder for Blender and FormVis and the agent folder (agent-output) are inside the data folder.

## Saving on Android

Android saves in these apps are meant to go through Android's own save sheet (ACTION_CREATE_DOCUMENT), where you choose the folder and the name. **FormDepth does not do this yet.** On Android the project and every Export write into FormDepth's own storage inside the app (`~` there is the app's private files folder), and the Android shell has no save sheet. Results made on Android stay in the app's project until this is built. This is a known gap; see [[Android]].

## Related

[[User-Manual]] · [[Manual-Depth-and-Masks]] · [[Manual-3D-and-Sending]] · [[Depth-and-Develop]]
