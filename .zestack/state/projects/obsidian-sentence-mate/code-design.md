# Code design

## Folders

Suggested by the AI. The human has no objection but has not built an Obsidian plugin before, so look at it again after the first real feature.

- `src/main.ts`: starts the plugin and connects the parts.
- `src/rewrite/`: plain logic. Finds the finished part, skips code and links, finds the text where AI is off. It never imports Obsidian, so Vitest can test it without opening the app.
- `src/ai/`: sends the request, reads the answer, loads the model list.
- `src/editor/`: watches typing, applies the change, shows the color, wave, and box, and handles vim keys.
- `src/settings/`: the settings page and the status bar menu.

Each test file sits next to the file it tests.

## Data

```ts
Session { id, from, to, original, changedWords: Range[], talk: TalkLine[], isWaiting, readsWholeNote, isRecent }
```

- The new text is not stored, because it is in the note between `from` and `to`.
- `original` is what the human wrote, so the box can show it and revert can bring it back.
- `talk` is what the human and AI said in the box. It belongs to that session only.
- The list of sessions lives only in memory. Old versions and talks are lost when Obsidian closes, and the human is OK with that.
- If the human keeps typing in the same part while AI is working, the answer is thrown away, so it never overwrites new words.

## Errors

Failures are quiet, because AI works by itself while the human writes and a popup each time would be annoying.

- The human's text stays as it was, and only the status bar button shows the problem, for example `no internet`.
- No retry of that part. The next pause makes a normal new request, and when it works the status bar goes back to normal.
- AI gets about 10 seconds to answer (a guess, tune later).
- A bad answer, such as extra sentences or changed code, is thrown away, because stopping AI from adding sentences is the reason for this plugin.

## Code style

Functions and plain data only, never mixed with classes, because the human wants one way and functions are easier to read and test. The only exception is a class Obsidian itself requires, such as the plugin and the settings page. Such a class holds no logic: it only calls our functions.
