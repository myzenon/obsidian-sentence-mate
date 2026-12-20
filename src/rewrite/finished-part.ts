import { Line, linePrefix, proseLines, splitLines } from './note';
import { protectedRanges } from './protected-text';
import { Range } from './range';

export interface Writing {
	note: string;
	cursor: number;
	pending: Range[];
	settled: Range[];
	isTyping: boolean;
}

const MIN_WORDS_WHILE_WRITING = 3;
const CLAUSE_END = /[.!?,;:]+(?=\s|$)/g;
const ABBREVIATION = /(?:^|[\s(])(?:e\.?g|i\.?e|etc|vs|approx|mr|mrs|ms|dr|no)\.$/i;

export function findFinishedPart(writing: Writing): Range | null {
	const lines = splitLines(writing.note);
	const prose = proseLines(lines);

	for (const pending of writing.pending) {
		for (const [index, line] of lines.entries()) {
			const lineEnd = line.from + line.text.length;
			if (lineEnd < pending.from || line.from > pending.to) continue;
			if (!prose[index]) continue;
			const part = finishedPartOfLine(writing, pending, line);
			if (part) return part;
		}
	}
	return null;
}

function finishedPartOfLine(
	{ note, cursor, settled, isTyping }: Writing,
	pending: Range,
	line: Line,
): Range | null {
	const lineEnd = line.from + line.text.length;
	const isWritingHere = cursor >= line.from && cursor <= lineEnd;
	const bodyStart = line.from + linePrefix(line.text).length;
	const pendingText = note.slice(
		Math.max(bodyStart, pending.from),
		Math.min(lineEnd, pending.to),
	);
	if (pendingText.trim() === '') return null;

	const visibleText = isWritingHere
		? line.text.slice(0, cursor - line.from)
		: line.text;
	const ends = clauseEnds(visibleText).map((end) => line.from + end);
	const finishedEnds = isTyping
		? ends.filter((end) => isNextSentenceStarted(visibleText, end - line.from))
		: ends;
	const limit = isWritingHere
		? (finishedEnds[finishedEnds.length - 1] ?? bodyStart)
		: lineEnd;

	const settledBefore = settled
		.filter(({ to }) => to <= pending.from)
		.map(({ to }) => to);
	const settledAfter = settled
		.filter(({ from, to }) => from >= pending.to && to > from)
		.map(({ from }) => from);

	const start = Math.max(
		bodyStart,
		...ends.filter((end) => end <= pending.from),
		...settledBefore,
	);
	const end = Math.min(
		limit,
		ends.find((clauseEnd) => clauseEnd >= pending.to) ?? lineEnd,
		...settledAfter,
	);
	if (end <= start) return null;

	const part = trimRange(note, { from: start, to: end });
	const words = note.slice(part.from, part.to).match(/\p{L}[\p{L}\p{N}'’-]*/gu);
	const minWords = isWritingHere ? MIN_WORDS_WHILE_WRITING : 1;
	return (words?.length ?? 0) >= minWords ? part : null;
}

function isNextSentenceStarted(text: string, end: number): boolean {
	return /[.!?]$/.test(text.slice(0, end)) && /^\s+\S/.test(text.slice(end));
}

function clauseEnds(text: string): number[] {
	const hidden = protectedRanges(text);
	return [...text.matchAll(CLAUSE_END)]
		.map((match) => match.index + match[0].length)
		.filter((end) => !ABBREVIATION.test(text.slice(0, end)))
		.filter((end) => !hidden.some(({ from, to }) => end > from && end <= to));
}

function trimRange(note: string, { from, to }: Range): Range {
	const text = note.slice(from, to);
	const leading = text.length - text.trimStart().length;
	return { from: from + leading, to: from + Math.max(leading, text.trimEnd().length) };
}
