import { Line, findPropertiesEnd, isTableRow, splitLines } from './note';
import { Range } from './range';

const NOTE_OFF = '%% ai-writing-assistant-off %%';
const SECTION_START = '%% ai-writing-assistant-off-start %%';
const SECTION_END = '%% ai-writing-assistant-off-end %%';
const COMMENT_LINE =
	/^[ \t]*%%[ \t]*ai-writing-assistant-off(-start|-end)?[ \t]*%%[ \t]*$/gm;

interface Comment extends Range {
	kind: 'note' | 'start' | 'end';
}

export interface TextChange extends Range {
	insert: string;
}

export function isNoteOff(note: string): boolean {
	return findComments(note).some(({ kind }) => kind === 'note');
}

export function offSections(note: string): Range[] {
	const sections: Range[] = [];
	let start: number | null = null;
	for (const { kind, from, to } of findComments(note)) {
		if (kind === 'start') start ??= from;
		if (kind === 'end' && start !== null) {
			sections.push({ from: start, to });
			start = null;
		}
	}
	return start === null ? sections : [...sections, { from: start, to: note.length }];
}

export function offRanges(note: string): Range[] {
	return isNoteOff(note) ? [{ from: 0, to: note.length }] : offSections(note);
}

export function isInside(ranges: Range[], { from, to }: Range): boolean {
	return ranges.some((range) => range.from <= from && to <= range.to);
}

export function touchesAny(ranges: Range[], { from, to }: Range): boolean {
	return ranges.some((range) => range.from <= to && from <= range.to);
}

export function toggleNoteOff(note: string): TextChange[] {
	const comments = findComments(note).filter(({ kind }) => kind === 'note');
	if (comments.length > 0) return removeLines(note, comments);

	const lines = splitLines(note);
	const firstLine = lines[findPropertiesEnd(lines) + 1];
	return firstLine
		? [{ from: firstLine.from, to: firstLine.from, insert: `${NOTE_OFF}\n` }]
		: [{ from: note.length, to: note.length, insert: `\n${NOTE_OFF}\n` }];
}

export function toggleSectionOff(note: string, selected: Range): TextChange[] {
	const sections = offSections(note);
	const commentsIn = (range: Range) =>
		findComments(note).filter(
			(comment) => comment.kind !== 'note' && isInside([range], comment),
		);

	const current = sections.find((section) => isInside([section], selected));
	if (current) return removeLines(note, commentsIn(current));

	const chosen = chosenLines(note, selected);
	const merged = sections
		.filter((section) => touchesAny([section], chosen))
		.reduce(
			(all, { from, to }) => ({
				from: Math.min(all.from, from),
				to: Math.max(all.to, to),
			}),
			chosen,
		);
	const comments = commentsIn(merged);
	const start = comments.find(
		({ kind, from }) => kind === 'start' && from === merged.from,
	);
	const end = comments.find(({ kind, to }) => kind === 'end' && to === merged.to);
	const changes = removeLines(
		note,
		comments.filter((comment) => comment !== start && comment !== end),
	);
	if (!start) {
		const { from } = merged;
		changes.unshift({ from, to: from, insert: `${SECTION_START}\n` });
	}
	if (!end) {
		const { to } = merged;
		const lastLine = note.slice(note.lastIndexOf('\n', to - 1) + 1, to);
		const blankLine = isTableRow(lastLine) ? '\n' : '';
		changes.push({ from: to, to, insert: `\n${blankLine}${SECTION_END}` });
	}
	return changes;
}

export function moveCursor(cursor: number, changes: TextChange[]): number {
	return changes.reduce((moved, { from, to, insert }) => {
		const isAfterCursor = from > cursor || insert.startsWith('\n');
		return isAfterCursor
			? moved
			: moved + insert.length - (Math.min(to, cursor) - from);
	}, cursor);
}

function chosenLines(note: string, selected: Range): Range {
	const lines = splitLines(note);
	const endOf = ({ from, text }: Line) => from + text.length;
	const firstAllowed = Math.min(findPropertiesEnd(lines) + 1, lines.length - 1);
	const lineAt = (at: number) =>
		Math.max(firstAllowed, lines.findIndex((line) => at <= endOf(line)));

	let first = lineAt(selected.from);
	let last = lineAt(selected.to);
	if (selected.from === selected.to) {
		const isText = (line?: Line) =>
			line !== undefined &&
			line.text.trim() !== '' &&
			findComments(line.text).length === 0;
		if (isText(lines[first])) {
			while (first > firstAllowed && isText(lines[first - 1])) first--;
			while (isText(lines[last + 1])) last++;
		}
	}
	const firstLine = lines[first];
	const lastLine = lines[last];
	return {
		from: firstLine?.from ?? note.length,
		to: lastLine ? endOf(lastLine) : note.length,
	};
}

function removeLines(note: string, lines: Range[]): TextChange[] {
	return lines.map(({ from, to }) => ({
		from,
		to: Math.min(to + 1, note.length),
		insert: '',
	}));
}

function findComments(note: string): Comment[] {
	return [...note.matchAll(COMMENT_LINE)].map((match) => ({
		from: match.index,
		to: match.index + match[0].length,
		kind:
			match[1] === '-start' ? 'start' : match[1] === '-end' ? 'end' : 'note',
	}));
}
