Current task: none

## Outcome

AI no longer works on the same heading again and again.

## Work context

- `src/rewrite/finished-part.ts`: decides which text goes to AI.
- `src/editor/writing-state.test.ts`: the test that reproduces the bug.

## Approach

The typed line marker, such as `## `, stayed in `pending` after the heading was sent, so each pause sent the heading again. A line is now sent only when `pending` covers some of its text after the marker. (from code: `src/rewrite/finished-part.ts`) This also covers list items and quotes, because they had the same fault in the same place.

## Tasks

## Done when

The human types a heading in Obsidian and AI checks it only once.

## Verification

- `npm test` (80 tests), `npm run build`, and `npm run lint` pass. The new test failed before the fix.
- Released as 0.2.1 before a test in Obsidian. The human is not sure yet that the heading is checked only once.

## Later

- None.
