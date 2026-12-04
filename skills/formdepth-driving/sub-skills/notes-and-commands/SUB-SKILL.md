---
name: notes-and-commands
description: Adds, removes and clears FormDepth's notes, runs any catalogue command by name, and undoes or redoes changes through MCP. Use for note.add, note.remove, note.clear, formdepth_execute, formdepth_undo and formdepth_redo.
---

# Notes and commands

Start with `formdepth_status` and `formdepth_get_doc` (`sub-skills/connect-and-status/SUB-SKILL.md`), so you know the revision and the ids before you change anything.

## The three commands

| Command | Tool | Arguments | Effect |
| --- | --- | --- | --- |
| `note.add` | `formdepth_note_add` | `text`, a string of at most 2000 characters, not blank | Adds a note to the end of the list; the result holds the new note with its id. |
| `note.remove` | `formdepth_note_remove` | `id`, as `formdepth_get_doc` lists it | Removes that note; an id that does not exist is refused. |
| `note.clear` | `formdepth_note_clear` | none | Removes every note in one step. |

The live catalogue is the authority: an app made from FormDepth adds its own commands, and `formdepth_list_commands` shows them with their tools.

## Running a command by name

`formdepth_execute` runs any command of the catalogue: `{"command": "note.add", "params": {"text": "Call the printer shop"}}`. Use it for a command whose tool you cannot see; otherwise the command's own tool gives a clearer schema. Parameters are checked before anything runs: an unknown parameter, a wrong type or a text that is too long is refused with a sentence and changes nothing.

## Undo and redo

- Every command that changes the document is one undo step, labelled with the command's title (`Add Note`).
- `formdepth_undo` takes back the newest steps (`steps`, default 1) and answers the new revision and the labels taken back; `formdepth_redo` puts them back. A new change after an undo empties what can be redone.
- The history is the document's, not yours: the person's changes in the window are on it too. Before undoing, read `formdepth_get_doc` and undo only what you made, by count.

## Recipes

- Add three notes: three `formdepth_note_add` calls, then `formdepth_get_doc` to confirm three new ids and a revision three higher.
- Tidy duplicates: read the notes, pick the ids of the repeats, `formdepth_note_remove` each, read again.
- Start over: say that every note will go, `formdepth_note_clear`, and tell the person one `formdepth_undo` brings them back.
