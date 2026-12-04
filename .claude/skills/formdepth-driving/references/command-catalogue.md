# FormDepth command catalogue

Written by `./formdepth agents sync` from the engine's command catalogue; never edit it by hand. `./formdepth agents check` fails when it differs from the catalogue.

## Contents

- MCP tools: the 26 tools an agent sees, each with whether it only reads.
- Commands: the 20 catalogue commands with their titles, parameters and summaries, in name order.

## MCP tools

| Tool | Reads only | What it does |
| --- | --- | --- |
| `formdepth_execute` | no | Run any command by name with a JSON object of its parameters, for example {command: 'note.add', params: {text: 'Buy milk'}}. formdepth_list_commands gives the names and parameters. Returns {ok, command, result, revision}. |
| `formdepth_get_doc` | yes | Read the document: {notes: [{id, text}], revision}. The revision rises by one with every change, undo and redo included. |
| `formdepth_list_commands` | yes | List the command catalogue: each command's name, title, one-sentence summary, typed parameters, whether it only reads, and the cmd_* tool that runs it. An optional filter keeps the commands whose name, title or summary contains the word. |
| `formdepth_redo` | no | Redo changes that formdepth_undo took back, one step each. A new change after an undo empties what can be redone. Returns {revision, labels, label}. |
| `formdepth_status` | yes | Read what this FormDepth is: its version, the document's revision and note count, how many commands there are, its data folder, whether the window's engine is running, and the person's standing choice for outside agents (ask, allowed or blocked). Call it first. |
| `formdepth_undo` | no | Undo the last changes, one step per command. Returns {revision, labels, label}: the new revision and the titles of the commands taken back, newest first. Nothing to undo answers an empty labels list. |
| `cmd_depth_colour_maps` | yes | List the colour map names the colour format and the window's viewer take, each with 16 hex stops. Only reads. |
| `cmd_depth_run` | no | Make depth maps for pictures in the project with one model. Runs in the background and answers with a job id; depth events report each picture. Each picture gets an 8-bit preview plus the formats asked for, beside it in the project. Changes the notes; one undo step. An outside agent waits for the person to allow it in the window. |
| `cmd_depth_runtime` | yes | Say which model runtimes the engine has: ONNX Runtime and its providers, PyTorch and its device (cuda, mps or cpu), and the imaging packages. Models whose runtime is missing are refused with runtime_missing. Only reads. |
| `cmd_depth_status` | yes | Say which depth job runs, how far it is, how many wait, and how the last twenty went. Only reads. |
| `cmd_depth_stop` | no | Drop queued depth jobs and end the running one after the picture it is on. Changes the notes; one undo step. An outside agent waits for the person to allow it in the window. |
| `cmd_export_result` | no | Copy the files of one depth result (or every result of an item) out of the project into a folder on this computer. Files of the same name there are replaced. Changes the notes; one undo step. An outside agent waits for the person to allow it in the window. |
| `cmd_model_accept_licence` | no | Record that the person read and accepts a your-choice model's licence, so it may be downloaded and run. Only the person can do this, from the Models page. Changes the notes; one undo step. An outside agent waits for the person to allow it in the window. |
| `cmd_model_cancel` | no | Stop a model's download. What arrived is kept, and the next download continues from there. Changes the notes; one undo step. An outside agent waits for the person to allow it in the window. |
| `cmd_model_download` | no | Download a model's files from its publisher's Hugging Face repository at the pinned revision, checking each file's SHA-256. Runs in the background; model events report progress. A your-choice model is refused with licence_not_accepted until the person accepts its licence. Changes the notes; one undo step. An outside agent waits for the person to allow it in the window. |
| `cmd_model_get` | yes | Show one model's catalogue entry, its Hugging Face revision and files, and its state on this computer. Only reads. |
| `cmd_model_list` | yes | List every model in the catalogue with its licence, its group (free to use or your choice), its size, whether its licence is accepted and whether it is installed. Only reads. |
| `cmd_model_remove` | no | Delete a model's downloaded files from this computer. Its licence acceptance, if any, is kept. Changes the notes; one undo step. An outside agent waits for the person to allow it in the window. |
| `cmd_model_withdraw_licence` | no | Take back the acceptance of a your-choice model's licence. Its files stay until removed, but it will not run or download until accepted again. Changes the notes; one undo step. An outside agent waits for the person to allow it in the window. |
| `cmd_note_add` | no | Add a note with the given text to the end of the list. Changes the notes; one undo step. An outside agent waits for the person to allow it in the window. |
| `cmd_note_clear` | no | Remove every note from the list. Changes the notes; one undo step. An outside agent waits for the person to allow it in the window. |
| `cmd_note_remove` | no | Remove the note with the given id from the list. Changes the notes; one undo step. An outside agent waits for the person to allow it in the window. |
| `cmd_project_add` | no | Copy a picture from a path on this computer into the project. PNG, JPEG, WebP, BMP and TIFF are read. Changes the notes; one undo step. An outside agent waits for the person to allow it in the window. |
| `cmd_project_clear` | no | Remove every picture and result from the project. Original files elsewhere are not touched. Changes the notes; one undo step. An outside agent waits for the person to allow it in the window. |
| `cmd_project_list` | yes | List the project's pictures with their size, and the depth results made for each (model, input size, files, range). Only reads. |
| `cmd_project_remove` | no | Remove a picture and every result made for it from the project. The original file elsewhere is not touched. Changes the notes; one undo step. An outside agent waits for the person to allow it in the window. |

## Commands

| Command | Title | Reads only | Parameters | What it does |
| --- | --- | --- | --- | --- |
| `depth.colour_maps` | List Colour Maps | yes | none | List the colour map names the colour format and the window's viewer take, each with 16 hex stops. |
| `depth.run` | Make Depth Maps | no | `model` (string), `items` (string, optional), `input_size` (integer, optional), `formats` (string, optional), `colour_map` (string, optional), `near_white` (boolean, optional) | Make depth maps for pictures in the project with one model. Runs in the background and answers with a job id; depth events report each picture. Each picture gets an 8-bit preview plus the formats asked for, beside it in the project. |
| `depth.runtime` | Show Model Runtime | yes | `fresh` (boolean, optional) | Say which model runtimes the engine has: ONNX Runtime and its providers, PyTorch and its device (cuda, mps or cpu), and the imaging packages. Models whose runtime is missing are refused with runtime_missing. |
| `depth.status` | Depth Job Status | yes | none | Say which depth job runs, how far it is, how many wait, and how the last twenty went. |
| `depth.stop` | Stop Depth Maps | no | none | Drop queued depth jobs and end the running one after the picture it is on. |
| `export.result` | Export Depth Maps | no | `item` (string), `folder` (string), `result` (string, optional), `preview` (boolean, optional) | Copy the files of one depth result (or every result of an item) out of the project into a folder on this computer. Files of the same name there are replaced. |
| `model.accept_licence` | Accept Model Licence | no | `id` (string), `licence` (string) | Record that the person read and accepts a your-choice model's licence, so it may be downloaded and run. Only the person can do this, from the Models page. |
| `model.cancel` | Cancel Model Download | no | `id` (string) | Stop a model's download. What arrived is kept, and the next download continues from there. |
| `model.download` | Download Model | no | `id` (string) | Download a model's files from its publisher's Hugging Face repository at the pinned revision, checking each file's SHA-256. Runs in the background; model events report progress. A your-choice model is refused with licence_not_accepted until the person accepts its licence. |
| `model.get` | Show Model | yes | `id` (string) | Show one model's catalogue entry, its Hugging Face revision and files, and its state on this computer. |
| `model.list` | List Models | yes | none | List every model in the catalogue with its licence, its group (free to use or your choice), its size, whether its licence is accepted and whether it is installed. |
| `model.remove` | Remove Model | no | `id` (string) | Delete a model's downloaded files from this computer. Its licence acceptance, if any, is kept. |
| `model.withdraw_licence` | Withdraw Model Licence | no | `id` (string) | Take back the acceptance of a your-choice model's licence. Its files stay until removed, but it will not run or download until accepted again. |
| `note.add` | Add Note | no | `text` (string) | Add a note with the given text to the end of the list. |
| `note.clear` | Clear Notes | no | none | Remove every note from the list. |
| `note.remove` | Remove Note | no | `id` (string) | Remove the note with the given id from the list. |
| `project.add` | Add Picture | no | `path` (string) | Copy a picture from a path on this computer into the project. PNG, JPEG, WebP, BMP and TIFF are read. |
| `project.clear` | Clear Project | no | none | Remove every picture and result from the project. Original files elsewhere are not touched. |
| `project.list` | List Pictures | yes | none | List the project's pictures with their size, and the depth results made for each (model, input size, files, range). |
| `project.remove` | Remove Picture | no | `item` (string) | Remove a picture and every result made for it from the project. The original file elsewhere is not touched. |
