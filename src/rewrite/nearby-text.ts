import { offRanges } from './ai-off';
import { Range, removeRange } from './range';

const PARAGRAPHS_BEFORE = 2;
const PARAGRAPHS_AFTER = 1;

export interface NearbyText {
	before: string;
	after: string;
}

export function wholeNoteText(note: string, part: Range): NearbyText {
	const off = offRanges(note);
	const allowedText = (range: Range) =>
		off
			.reduce(removeRange, [range])
			.map(({ from, to }) => note.slice(from, to))
			.join('');
	return {
		before: allowedText({ from: 0, to: part.from }),
		after: allowedText({ from: part.to, to: note.length }),
	};
}

export function nearbyText(note: string, part: Range): NearbyText {
	const { before, after } = wholeNoteText(note, part);
	const breaksBefore = paragraphBreaks(before);
	const start = breaksBefore[breaksBefore.length - 1 - PARAGRAPHS_BEFORE]?.to ?? 0;
	const end = paragraphBreaks(after)[PARAGRAPHS_AFTER]?.from ?? after.length;
	return { before: before.slice(start), after: after.slice(0, end) };
}

function paragraphBreaks(text: string): Range[] {
	return [...text.matchAll(/\n[ \t]*\n/g)].map((match) => ({
		from: match.index,
		to: match.index + match[0].length,
	}));
}
