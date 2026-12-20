import { expect, test } from 'vitest';
import { nearbyText } from './nearby-text';
import { isAiOff, toggleAiOff } from './note';

test('sees the ai-off comment on its own line', () => {
	expect(isAiOff('# Title\n%% ai-off %%\ntext')).toBe(true);
	expect(isAiOff('%%ai-off%%')).toBe(true);
	expect(isAiOff('I write %% ai-off %% to stop it')).toBe(false);
	expect(isAiOff('text')).toBe(false);
});

test('reads the current paragraph, two before it, and one after it', () => {
	const note = 'one\n\ntwo\n\nthree\n\nfour PART end\n\nfive\n\nsix';
	const from = note.indexOf('PART');
	expect(nearbyText(note, { from, to: from + 4 })).toEqual({
		before: 'two\n\nthree\n\nfour ',
		after: ' end\n\nfive',
	});
});

test.each([
	['text', '%% ai-off %%\ntext'],
	['', '%% ai-off %%\n'],
	['---\na: 1\n---\ntext', '---\na: 1\n---\n%% ai-off %%\ntext'],
	['---\na: 1\n---', '---\na: 1\n---\n%% ai-off %%\n'],
])('turns AI off and on again in %j', (note, offNote) => {
	const toggle = (text: string) => {
		const { from, to, insert } = toggleAiOff(text);
		return text.slice(0, from) + insert + text.slice(to);
	};
	expect(toggle(note)).toBe(offNote);
	expect(isAiOff(toggle(offNote))).toBe(false);
});
