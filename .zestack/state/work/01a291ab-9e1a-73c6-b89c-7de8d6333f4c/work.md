Current task: `01a291ad-1fbb-711b-a58a-2cf96cc91794`

## Outcome

The human can go to any change with a vim key, a hotkey, or the mouse, talk to AI about it in a box, and switch models or turn AI off from the status bar.

## Work context

- `src/editor/box.ts` and `talk.ts`: the box and the talk with AI.
- `src/editor/go-to-session.ts` and `vim-keys.ts`: moving between sessions.
- `src/settings/status-menu.ts`: the status bar menu.
- `src/ai/chat.ts`: the prompt for the talk.

## Approach

Chosen by the AI while building, the human can change each one:
- The color stays on the session the human visited until they type or click in the note.
- The hotkey without vim has no number, so each press goes one session older.
- `revert` or `undo` alone works at once without asking AI.
- The menu lists up to 4 recently chosen models, not the models used most.
- `answer not used` keeps the icon green, because AI still works.
- The commands for the hotkeys have no default key. The human sets them in Obsidian's Hotkeys page.

## Tasks

### `01a291ad-1fbb-711b-a58a-2cf96cc91794` — Build the keys, the box, the hotkeys, the hover, and the status bar menu
Focus: the human uses it in real notes and reports the result later

## Done when

The human has used the keys, the box, and the menu with their own OpenCode Go key and says they work.

## Verification

- `npm test` (76 tests), `npm run build`, and `npm run lint` pass.
- Tested by the AI in a separate Obsidian on Mac with a fake AI server and vim mode on: `\r`, `\2r`, `\R`, the box, why, a reason, a refused answer, reading the whole note, revert, hover, the command, and the status bar menu.
- Linux works. (tested by the human)
- Not tested: Windows.

## Later

- None.
