import { expect, test } from 'vitest';
import { nearbyText, wholeNoteText } from './nearby-text';

function partIn(note: string) {
	const from = note.indexOf('PART');
	return { from, to: from + 4 };
}

test('reads the current paragraph, two before it, and one after it', () => {
	const note = 'one\n\ntwo\n\nthree\n\nfour PART end\n\nfive\n\nsix';
	expect(nearbyText(note, partIn(note))).toEqual({
		before: 'two\n\nthree\n\nfour ',
		after: ' end\n\nfive',
	});
});

test('never reads text that is off', () => {
	const off = (text: string) =>
		`%% ai-writing-assistant-off-start %%\n${text}\n%% ai-writing-assistant-off-end %%`;
	const note = `one\n\n${off('SECRET a')}\n\ntwo PART end\n${off('SECRET b')}\n\nthree\n\n%% ai-writing-assistant-off-start %%\nSECRET c`;
	for (const read of [nearbyText, wholeNoteText]) {
		const { before, after } = read(note, partIn(note));
		expect(before + after).not.toContain('SECRET');
		expect(before).toContain('one');
		expect(after).toContain('three');
	}
});
