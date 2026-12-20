Current task: `01a291a2-2fed-7ce0-9148-4e0af8f71787`

## Outcome

The human types in a note and stops. AI fixes the finished part in place, and the changed words show in a soft color with a wave.

## Work context

- `src/rewrite/`: plain logic and its tests.
- `src/editor/`: `writing-state.ts` holds what was typed and the sessions, `rewriter.ts` runs one session.
- `src/ai/`: `chat.ts` holds the prompt, `client.ts` sends the request.
- `test-vault/`: the human's vault for testing by hand, not in git. It links to the built `main.js`.

## Approach

Only the main path. The box, talking to AI, vim keys, hotkey, mouse hover, and the status bar menu come in the second feature.

Chosen by the AI while building, the human can change each one:
- The pause is 1 second. A finished sentence goes to AI without the pause once the next one starts, and a finished line goes when Enter is pressed. A part that ends with a comma waits for the pause.
- AI reads the current paragraph, 2 before it, and 1 after it.
- The wave plays once. The color stays until AI starts on a new part, or an undo.
- A good part turns light green, and an answer that is thrown away shows `answer not used`. Several good parts checked together all turn green.
- Finished parts run at the same time, each with its own wave.
- In the raw text of a table, rows are skipped. A cell edited in Live Preview works.
- The default model is `claude-haiku-5-5`. With the human's key it answered in 1 second with 386 tokens sent and 31 received, against 1.9 seconds, 309 and 143 for `deepseek-v4.1-flash`. (tested by the human)
- A clause with fewer than 3 words waits for the next one while the human is still on that line.
- Only typed text is sent. Pasted text and old text are left alone.
- Text that AI already changed is not sent again, also after an undo or when the human edits inside it.

## Tasks

### `01a291a2-2fed-7ce0-9148-4e0af8f71787` — Build the main path, from pause to colored change
Focus: the human uses it in real notes and reports the result later

## Done when

The human has written with it using their own OpenCode Go key and says it works.

## Verification

- `npm test`, `npm run build`, and `npm run lint` pass. Lint shows 3 warnings: two about the spelling of names, one about a newer way to build settings pages.
- Tested by the AI in a separate Obsidian 1.15.0 on Mac with a fake AI server: clause change, undo (also vim `u`), off comments for a note, a section, and a table, refused answers, limit reached, typing while AI works, settings page.
- Linux works. (tested by the human)
- Not tested: Windows, and the quality of the changes in real notes.

## Later

Both wait for the human's report from real usage:
- Type `weird` in the box to save the human's sentence and AI's version in one note, as examples for tuning the prompt.
- Try the plugin on Windows.
