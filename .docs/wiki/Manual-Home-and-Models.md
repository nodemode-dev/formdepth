# Home and Models

FormDepth opens on Home. From there you start a project, open the models you need, and read the manual. This page covers Home, the Models page and the three pieces of software the models run on.

## Home

Home's side panel has these entries:

| Entry | What it shows |
| --- | --- |
| Start | "Start from your pictures or video" with **Choose files** and **Open a folder**, This computer's project with its picture and map counts, and What FormDepth makes |
| Recent projects | the one project this version keeps on this computer |
| Models | every model FormDepth can download (below) |
| Manual | the manual inside the window, with What changed (every version's notes) and Releasing beside it; a contents column and a search field that keeps only sections whose titles hold a word (Enter goes to the first) |
| Workspace | leaves Home for the four modules; **Open the workspace** and Home in the top bar do the same |
| Agents | Claude Code, Codex, OpenCode, Grok Build and Ollama, each opening the agent dock on that program |
| Preferences | at the foot of the panel; see [[Manual-Settings-and-Keys]] |

Drag the side panel's edge to make it wider or narrower, or use the tab on its edge to hide it; FormDepth remembers both. In a window narrower than 720 pixels the entries become a row at the top.

F1, or Manual in Search Commands (Ctrl+K), opens the manual from anywhere. Preferences, General, "Open on Home when FormDepth starts" decides whether a new start shows Home or the workspace.

## Models

No model comes with FormDepth. Each card names the model, its family, a badge for its group, its licence (a link to the licence text), its size and its Hugging Face repository at the revision FormDepth downloads. There are eighteen models in two groups.

| Group | Models | What it means |
| --- | --- | --- |
| Free to use | Depth Anything V2 Small; Depth Anything 3 Small, Base, Large 1.1, Mono Large and Metric Large; Video Depth Anything Small (video only); MoGe-2 Small, Base and Large; SAM 2.1 Tiny and Base Plus, each also "for video" | any use, commercial work included (Apache-2.0 or MIT) |
| Your choice | Depth Anything V2 Base and Large; Depth Anything 3 Giant 1.1 and Nested Giant Large 1.1 | non-commercial use only (CC BY-NC 4.0). Read the licence, then tick the box on the card to accept it. Download stays off until you do; untick to withdraw. Only you can tick it, never an agent |

On a card:

1. **Download** shows a bar and how much has arrived.
2. **Cancel** keeps what arrived; the next Download continues from there.
3. Every file is checked against its SHA-256 before it counts. A file that does not match is deleted and the card says so.
4. **Remove** deletes the model's files from this computer.

A model whose runtime is missing still downloads. Its card says it needs PyTorch, and the run bar and Video's run panel mark it "(needs PyTorch)" and open this page when you try to run it. The run bar only offers models that are installed, and accepted where they need to be.

## Model runtime

The Models page starts with three cards.

| Card | What it does | What to do |
| --- | --- | --- |
| ONNX Runtime | Comes with FormDepth. Runs Depth Anything V2 Small and SAM 2.1's picture masks, so a first depth map needs only V2 Small's download | nothing |
| PyTorch | Runs every other model: V2 Base and Large, Depth Anything 3, Video Depth Anything, MoGe-2 and following a mask through video. About 1 GB on CPU, more with CUDA | pick Standard build or CPU only (smaller; right for a computer without an NVIDIA card) and press Install. The card shows pip's progress on one line; Cancel keeps what arrived. In an installed FormDepth it goes into a runtime folder in FormDepth's data, made with a Python of the engine's own version, which the card names: install that Python from python.org first if you do not have it. No restart is needed |
| FFmpeg | Reads and writes video. FormDepth never bundles it | the card gives the line that installs it here (Homebrew on a Mac, winget on Windows, your package manager on Linux). Press Look again once it is in |

From a checkout, `./formdepth install-ml` installs the ONNX tier and `./formdepth install-ml --torch` adds PyTorch to the engine's own environment, as the card does.

## Steps: get set up for video

1. Models, PyTorch: choose Standard build (with an NVIDIA card) or CPU only, then Install. Wait for Ready.
2. Models, FFmpeg: run the line the card shows in a terminal, then press Look again.
3. Download Video Depth Anything Small.
4. Add a video (Ctrl+O) and go to [[Manual-Library-and-Video]].

## On Android

The Models page is the same, but only ONNX models run there: Depth Anything V2 Small and SAM 2.1 Tiny and Base Plus. PyTorch cannot be installed and video is not available. See [[Manual-Android-and-Touch]].

## Related

[[User-Manual]] · [[Manual-Depth-and-Masks]] · [[Models-and-Runtime]]
