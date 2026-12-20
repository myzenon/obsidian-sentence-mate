# Requirements

## Goal

An Obsidian plugin that improves the human's English sentence by sentence while they write. The human writes everything themselves. AI makes the same sentence better and never adds new ideas or extra sentences.

Why:
- English is not the human's first language. They often misspell or pick the wrong word, and AI sometimes has a better word or a better sentence.
- AI chat doesn't work for this, because one sentence from the human comes back as fifty.

## Why build our own

The existing plugins we found need a select, a click, or a command for every rephrase, which is not close to what the human needs. (from docs: READMEs of RephraseThis, AI Refiner, Proofreader, Hemingway; not run, and other plugins may have been missed)

## How it works

1. **AI decides how much to change.** It leaves a good sentence alone, fixes small parts, or rephrases. The human can object.
2. **When AI acts.** When the human stops typing, AI changes the finished parts in place, even in the middle of a sentence, because the human writes long sentences with commas. A finished sentence doesn't wait for that: AI starts on it as soon as the human starts writing the next one. It never touches the part still being written.
3. **How a change shows.** While AI works on a part, that part has a soft background color with a moving wave. When the answer arrives, the changed words get a same soft color with a small wave. When the sentence is already good, the whole sentence gets a very light green, so the human knows it is not stuck. The green goes away when AI starts on the next part. All of this is only on screen. When AI's answer is thrown away, the status bar shows `answer not used`.
4. **Rewriting session.** Each sentence or finished part that AI changes is its own session, also when several change after the same pause, so the human can talk about or revert one without touching the others. The focus is on the last session, and vim keys can also go to older ones, for example 2 or 3 sessions back. The leader key is `\`: `\r` goes to the last session, `\2r` goes 2 sessions back, and `\R` goes to a newer one. `\r` with a number always counts from the last session, so it opens the same one again after the box closes or after a talk. They can be changed in settings.
5. **Talking about a change.** A small box shows what the human wrote and one input line. It opens under the last line of the sentence, or above the first line when there is no room below, so it never covers the sentence. The human's cursor stays where it was while the box is open and after it closes. The main purpose is to let AI understand why the human chose those words. Reverting is also done through the input line.
6. **Three ways to open the box.** A vim key, a different hotkey without vim, or a mouse hover that shows it as a tooltip.
7. **Sessions are separate.** What the human explains stays only in that session.
8. **What AI reads.** The current paragraph and a few more around it, to use fewer tokens. When AI doesn't understand enough, the human can tell it in the input line to read the entire document.
9. **What AI never changes.** Code blocks, inline code, links, file paths, commands, and the properties at the top of a note. It can read them for context.

10. **Turning it off.** Comments in the note do it, because the human uses several computers and the note goes to all of them. They are Obsidian comments, so they are hidden in reading view. The status bar menu writes and removes them, so the human never has to type them.
    - `%% sentence-mate-off %%` at the top turns the whole note off. It wins over sections.
    - `%% sentence-mate-off-start %%` and `%% sentence-mate-off-end %%` turn off the section between them. Without the end comment, AI stays off until the end of the note.
    - Text that is off is never sent, also not as nearby text or when AI reads the whole note.
11. **Status bar button.** It shows the `wand-sparkles` icon and the current model. The icon is green when AI is on where the cursor is, orange when it is off there, and red when a problem stops AI. Next to the orange icon, the text is `Note disabled` for a disabled note, `Section disabled` for a disabled section, and nothing when AI is disabled everywhere. The green is dark, so it doesn't distract. Clicking it opens a small menu: "Enable" (everywhere), "Disable this note", "Disable this section" (the selected text, or the paragraph at the cursor), the models used most, and "More models..." with the full list and search. The human never has to type a model name.
12. **Settings page.** For things set once: the AI provider, its address, and the API key, with a "Test connection" button that sends one sentence and shows the time and the tokens used. The list has OpenCode Go, OpenAI, OpenRouter, Google Gemini, DeepSeek, Groq, Mistral, xAI, Ollama, and LM Studio, for other people who want to use the plugin. Choosing one fills in the address. Each provider has its own saved key, so a key is never sent to another company. "Custom" takes any address that accepts the OpenAI format. One provider at a time is enough for now.

## Scope

- The plugin's name is **Sentence Mate**, with the id `sentence-mate` and the repo `myzenon/obsidian-sentence-mate`.
- Shared only through GitHub, installed with BRAT. It is not submitted to the Obsidian Community directory.
- Desktop only: Mac, Linux, and Windows, because the human uses all three. No phone for now.

## AI provider

The human's OpenCode Go plan, with `claude-haiku-5-5` as the default model. Its docs say clients should send typical coding agent traffic. The human knows this and accepts it. (from docs: https://opencode.ai/docs/console/go/)

## Open

- How long the pause is before AI acts.
- How many paragraphs AI reads: 1, or 2 to 3 more (not decided).
- Whether the wave plays once, and when the color goes away.
- Sentence test, agreed but paused: run about 20 real sentences through the model, and the human marks each result good or weird. Fine-tuning the wording waits for this.
