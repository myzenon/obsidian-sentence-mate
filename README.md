# Writer Assistant

An Obsidian plugin that improves your English sentence by sentence while you write.

You write everything yourself. AI only improves the same sentence, in place. It is told never to add ideas or extra sentences, and the plugin throws away an answer that adds a sentence.

![A sentence is improved while the next one is typed, then the old words are brought back](docs/demo.gif)

In this recording, AI improves the first sentence while the second one is typed. The second sentence is already good, so it turns light green. Then `\r` opens the box, and `revert` brings the old words back. The recording uses a saved answer from `claude-haiku-5-5`.

## How it works

AI starts on a sentence when you start the next one, when you press Enter, or when you stop typing for 1 second. It leaves a good sentence alone, fixes small mistakes, or rephrases.

| What you see | What it means |
|---|---|
| A moving wave behind the text | AI is working on it |
| Soft color on some words | AI changed these words |
| Light green on the whole sentence | AI checked it, and it was already good |
| `ai: answer not used` in the status bar | AI's answer was thrown away, and your text stays |

Only text you type is sent to be improved. Pasted text and old text are left alone. Code, links, file paths, commands, and the properties at the top of a note are never changed.

## Talk about a change

Open the box of a change to see what you wrote. Then tell AI what you meant, ask why, or type `revert` to get your own words back.

![The box under a changed sentence shows what the writer wrote](docs/box.png)

| Way | How |
|---|---|
| Vim keys | Needs Obsidian's Vim mode. `\r` opens the last change, `\2r` the second last, and `\R` goes to a newer one. You can change the keys in the settings. |
| Hotkeys | Set your own for "Go to the older change" and "Go to the newer change" in Obsidian's Hotkeys page. |
| Mouse | Hover over a colored change. |

## Install

The plugin is for desktop only and needs Obsidian 1.11.4 or newer. It is not in the community plugin list. Install it with [BRAT](https://github.com/TfTHacker/obsidian42-brat):

1. Install and turn on BRAT from Community plugins.
2. Run BRAT's command to add a beta plugin, and paste `myzenon/obsidian-writer-assistant`.
3. Open the Writer Assistant settings, choose your AI provider, and paste your API key.
4. Choose a model and click **Test**. It shows the answer, the time, and the tokens used.

You need your own API key, and your provider may charge you. The settings list has OpenCode Go, OpenAI, OpenRouter, Google Gemini, DeepSeek, Groq, Mistral, xAI, Ollama, and LM Studio. "Custom" takes any address that accepts the OpenAI Chat Completions format. Only OpenCode Go has been tested with real answers.

## Privacy

- **What is sent:** the part you wrote, its paragraph, up to 2 paragraphs before it, and 1 after it. In the box, your messages are sent too. The whole note can also be sent when you talk in the box. This is meant for when you ask AI to read it, but the model decides.
- **Where it goes:** directly to the AI provider you chose. The plugin has no server of its own and collects no usage data.
- **Your API key:** kept in Obsidian's secret storage on your device, not in your vault files.
- **Turn it off for one note:** add a line with `%% ai-off %%`, or choose "Off for this note" in the status bar menu. Nothing from that note is sent.
- **Turn it off everywhere:** click the model name in the status bar and turn off "AI on".

## Development

```
npm install
npm run dev      # build again after each change
npm run build    # check types and build
npm test
npm run lint
```

## License

[MIT](LICENSE)
