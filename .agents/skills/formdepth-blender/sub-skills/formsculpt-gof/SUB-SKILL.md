---
name: formsculpt-gof
description: Hands a FormDepth relief mesh to FormSculpt's GoF folder so FormSculpt's receivers in Blender, Unreal and FormSurface pick it up. Use for formdepth_bridge_send_formsculpt, formdepth_bridge_formsculpt_status, the GoF targets, and why Unity is refused.
---

# FormSculpt's GoF folder

GoF is FormSculpt's hand-off: a folder of mesh files plus `gof.json`, which FormSculpt's own receivers read (its Blender add-on, its Unreal script, and FormSurface through FormSculpt's engine). FormDepth writes its files there and adds its own entries in FormSculpt's format; it never changes FormSculpt's entries or files.

## Find the folder

`formdepth_bridge_formsculpt_status` (read only) answers `folder`, `source` (how it was found), `running` (FormSculpt answering on this computer), `objects` (entries in `gof.json`) and `sent` (FormDepth's recent entries). It is found in this order:

| Order | Where |
| --- | --- |
| 1 | `FORMSCULPT_GOF` in the engine's environment |
| 2 | the running FormSculpt's own answer, which is its data folder's GoF while it runs |
| 3 | `FSC_DATA_DIR/GoF` |
| 4 | `Formsculpt/GoF` in the home folder, FormSculpt's default |

`folder` on the send overrides all four.

## Send

`formdepth_bridge_send_formsculpt {item, result, target}`, asked of the person in FormDepth's window every time:

| `target` | Writes | Picked up by |
| --- | --- | --- |
| `blender` (default) | a textured GLB with normals and the camera | FormSculpt's Blender add-on (its own Import from GoF) |
| `unreal` | the same GLB | FormSculpt's Unreal receiver |
| `formsurface` | the same GLB, whose UVs FormSurface needs | FormSurface, handed over at once when FormSculpt and FormSurface run; otherwise it waits in GoF |
| `any` | an OBJ with normals and UVs | any app the person opens it in |

`unity` is refused: FormSculpt sends Unity FBX, which FormDepth does not write; offer `any` for an OBJ.

Optional: `decimate` (200,000 by default), `metric`, `step`, `scale`, a mask (`mask`, `mask_mode`, `fit`) and the adjustments. The answer gives the folder, the file's path and the `gof.json` entry: `formdepth_[stem]` as its file, `from: formdepth`, `item`, `result`, `id: null` and `returns: false`.

## Which bridge

The Blender add-on in this pack and FormSculpt's Blender add-on are different add-ons. FormDepth Link brings sends from FormDepth with a matched camera and a live plane; FormSculpt's add-on brings whatever is in GoF. Send to Blender directly unless the person works through FormSculpt.

## Traps

- Nothing comes back from GoF into FormDepth; `returns` is false.
- Sending the same result again replaces FormDepth's own file and entry, never a FormSculpt one.
- A FormSculpt that is not running still gets the file; its receivers find it when they next look.
