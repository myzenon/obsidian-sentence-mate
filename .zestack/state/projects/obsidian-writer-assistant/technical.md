# Technical

## Language and base

TypeScript, starting from the official Obsidian sample plugin, because it already has the build setup (esbuild) and a linter (ESLint) with rules made for Obsidian. (from docs: https://github.com/obsidianmd/obsidian-sample-plugin)

## Calling AI

A direct web request in the OpenAI Chat Completions format, with no AI library, because the human wants to use any AI later and most providers accept this format. The address, key, and model are settings, so changing the AI doesn't change the code.

- OpenCode Go address: `https://opencode.ai/inference/go/openai/v1` (from docs: https://opencode.ai/docs/console/api/inference/)
- Every text model on Go also works through this format. (from docs: https://opencode.ai/docs/console/go/)
- Go refuses a request without an `x-opencode-session` header. (tested by the AI: a request without a key returned `MissingSessionID`) Each rewriting session sends its own ID.
- Only OpenCode gets that header.
- The addresses of the online providers exist and refuse a wrong key. That they, Ollama, and LM Studio give usable answers in this format is an (AI guess, not checked).
- Anthropic is not in the list, because its docs say this format is mainly for testing. (from docs: https://platform.claude.com/docs/en/cli-sdks-libraries/libraries/openai-sdk)

## Tests

Vitest for the plain logic, such as finding the finished part, never changing code or links, and respecting the off comments, because a bug there could damage the human's notes. The human checks the look and feel by hand in a separate test vault: the wave, the box, and the vim keys. No automatic tests that open Obsidian, because they are too much work for a plugin only the human uses.

## Commands

- `npm run dev`: builds `main.js` again after each change.
- `npm run build`: checks types and builds.
- `npm test`: runs all tests. One file: `npx vitest run src/rewrite/answer.test.ts`. One test: add `-t "name"`.
- `npm run lint`: runs ESLint.

esbuild is newer than in the sample plugin, because Vitest needs 0.27 or later. (tested by the AI: npm refused the sample's version)
