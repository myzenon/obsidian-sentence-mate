import { expect, test } from 'vitest';
import { findFinishedPart } from './finished-part';
import { Range } from './range';

function finished(
	noteWithCursor: string,
	{ pendingFrom = 0, settled = [] as Range[], isTyping = false } = {},
): string | null {
	const cursor = noteWithCursor.lastIndexOf('|');
	const note = noteWithCursor.slice(0, cursor) + noteWithCursor.slice(cursor + 1);
	const pending = [{ from: pendingFrom, to: cursor }];
	const part = findFinishedPart({ note, cursor, pending, settled, isTyping });
	return part && note.slice(part.from, part.to);
}

test('takes the clauses before the one still being written', () => {
	expect(
		finished('it support many user, like 1000 users in the same time, but the data|'),
	).toBe('it support many user, like 1000 users in the same time,');
});

test('waits when nothing is finished yet', () => {
	expect(finished('the system needs to support|')).toBeNull();
});

test('takes a full sentence as soon as it ends', () => {
	expect(finished('She go to the office yesterday.|')).toBe(
		'She go to the office yesterday.',
	);
});

test('takes a line without an ending once the cursor left it', () => {
	expect(finished('She go to the office\n|')).toBe('She go to the office');
});

test('takes only what was written since the last session', () => {
	const done = 'It works well,';
	expect(
		finished(`${done} but it fail when empty, so|`, {
			pendingFrom: done.length,
			settled: [{ from: 0, to: done.length }],
		}),
	).toBe('but it fail when empty,');
});

test('does not end a clause at an abbreviation', () => {
	expect(finished('it support many database, e.g. |')).toBe(
		'it support many database,',
	);
	expect(finished('it support many database e.g. |')).toBeNull();
});

test('does not end a clause inside inline code or a link', () => {
	expect(finished('we should call `merge(a, b|')).toBeNull();
	expect(finished('we should read [[one, two three|')).toBeNull();
});

test('leaves list, heading, and quote markers out', () => {
	expect(finished('- [ ] fix the login bug.|')).toBe('fix the login bug.');
	expect(finished('## Overveiw\n|')).toBe('Overveiw');
	expect(finished('> he say it work.|')).toBe('he say it work.');
});

test('skips properties, code blocks, math, and comments', () => {
	expect(finished('---\ntitle: my note here.|\n---\n')).toBeNull();
	expect(finished('```ts\nconst a = b, c is here.|\n```')).toBeNull();
	expect(finished('$$\na is b, c is here.|\n$$')).toBeNull();
	expect(finished('%%\nnote to my self here.|\n%%')).toBeNull();
	expect(finished('    const a is indented code.|')).toBeNull();
});

test('skips whole table rows, because each cell has its own editor', () => {
	expect(finished('| he say it work | b |\n|')).toBeNull();
});

test('finds prose again after a code block', () => {
	const code = '```\ncode\n```\n';
	expect(finished(`${code}he say it work.|`, { pendingFrom: code.length })).toBe(
		'he say it work.',
	);
});

test('leaves out text after the cursor', () => {
	expect(finished('it work fine now, | but the old text stays.')).toBe(
		'it work fine now,',
	);
});

test('while typing, takes a sentence once the next one starts', () => {
	const typing = { isTyping: true };
	expect(finished('She go to the office.|', typing)).toBeNull();
	expect(finished('She go to the office. |', typing)).toBeNull();
	expect(finished('She go to the office. t|', typing)).toBe('She go to the office.');
	expect(finished('She go to the office. then, he say|', typing)).toBe(
		'She go to the office.',
	);
	expect(finished('She go to the office\n|', typing)).toBe('She go to the office');
});

test('while typing, leaves finished clauses for the pause', () => {
	const typing = { isTyping: true };
	expect(finished('it support many user, but the data|', typing)).toBeNull();
	expect(finished('it support many database, e.g. mysql|', typing)).toBeNull();
});
