import { EditorState } from '@codemirror/state';
import { expect, test } from 'vitest';
import {
	isNoteOff,
	moveCursor,
	offRanges,
	TextChange,
	toggleNoteOff,
	toggleSectionOff,
} from './ai-off';

const NOTE = '%% ai-writing-assistant-off %%';
const START = '%% ai-writing-assistant-off-start %%';
const END = '%% ai-writing-assistant-off-end %%';

function apply(note: string, changes: TextChange[]): string {
	return EditorState.create({ doc: note }).update({ changes }).state.doc.toString();
}

function toggleSection(noteWithMarks: string): string {
	const from = noteWithMarks.indexOf('|');
	const to = noteWithMarks.lastIndexOf('|');
	const note = noteWithMarks.replaceAll('|', '');
	const selected = { from, to: to === from ? from : to - 1 };
	const changes = toggleSectionOff(note, selected);
	const cursor = moveCursor(selected.to, changes);
	const text = apply(note, changes);
	return `${text.slice(0, cursor)}|${text.slice(cursor)}`;
}

function offText(note: string): string[] {
	return offRanges(note).map(({ from, to }) => note.slice(from, to));
}

test('turns the whole note off, also around sections', () => {
	const note = `a\n${START}\nb\n${END}\n${NOTE}\nc`;
	expect(offText(note)).toEqual([note]);
});

test('turns only sections off', () => {
	expect(offText(`a\n${START}\nb\n${END}\nc\n${START}\nd\n${END}`)).toEqual([
		`${START}\nb\n${END}`,
		`${START}\nd\n${END}`,
	]);
});

test('stays off until the end when the end comment is missing', () => {
	expect(offText(`a\n${START}\nb\n\nc`)).toEqual([`${START}\nb\n\nc`]);
});

test('reads comments only on their own line', () => {
	expect(offText(`I write ${NOTE} here`)).toEqual([]);
	expect(offText(`a\n${END}\nb`)).toEqual([]);
	expect(offText('%%ai-writing-assistant-off%%\na')).toHaveLength(1);
});

test.each([
	['text', `${NOTE}\ntext`],
	['', `${NOTE}\n`],
	['---\na: 1\n---\ntext', `---\na: 1\n---\n${NOTE}\ntext`],
	['---\na: 1\n---', `---\na: 1\n---\n${NOTE}\n`],
])('turns the note off and on again in %j', (note, offNote) => {
	expect(apply(note, toggleNoteOff(note))).toBe(offNote);
	expect(isNoteOff(apply(offNote, toggleNoteOff(offNote)))).toBe(false);
});

test('puts comments around the paragraph at the cursor, and removes them again', () => {
	const on = 'a\n\nb1\nb|2\n\nc';
	const off = `a\n\n${START}\nb1\nb|2\n${END}\n\nc`;
	expect(toggleSection(on)).toBe(off);
	expect(toggleSection(off)).toBe(on);
});

test('puts comments around an empty line, with the cursor between them', () => {
	expect(toggleSection('a\n\n|')).toBe(`a\n\n${START}\n|\n${END}`);
});

test('puts comments around the selected lines', () => {
	expect(toggleSection('a\nb|1\n\nb2|\nc')).toBe(
		`a\n${START}\nb1\n\nb2|\n${END}\nc`,
	);
});

test('joins a section that the selection touches', () => {
	const result = toggleSection(`|a\n${START}\nb|\nc\n${END}\nd`).replace('|', '');
	expect(result).toBe(`${START}\na\nb\nc\n${END}\nd`);
});

test('does not join the section above when the cursor is under it', () => {
	const result = toggleSection(`${START}\na\n${END}\nb|\n`);
	expect(result).toBe(`${START}\na\n${END}\n${START}\nb|\n${END}\n`);
});

test('keeps the properties at the top', () => {
	expect(toggleSection('|---\na: 1\n---\ntext|')).toBe(
		`---\na: 1\n---\n${START}\ntext|\n${END}`,
	);
});

test('leaves a blank line after a table, so the comment is not a row', () => {
	const table = '| a |\n| - |\n| b |';
	expect(apply(table, toggleSectionOff(table, { from: 0, to: 0 }))).toBe(
		`${START}\n${table}\n\n${END}`,
	);
});

test('joins two sections and the text between them', () => {
	const result = toggleSection(`${START}\na|\n${END}\nb\n${START}\nc|\n${END}\nd`);
	expect(result.replace('|', '')).toBe(`${START}\na\nb\nc\n${END}\nd`);
});

test('closes a section that has no end comment when it is joined', () => {
	expect(toggleSection(`|a\n${START}\nb|`).replace('|', '')).toBe(
		`${START}\na\nb\n${END}`,
	);
});
