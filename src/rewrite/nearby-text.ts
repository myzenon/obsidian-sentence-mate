import { Range } from './range';

const PARAGRAPHS_BEFORE = 2;
const PARAGRAPHS_AFTER = 1;

export interface NearbyText {
	before: string;
	after: string;
}

export function nearbyText(note: string, part: Range): NearbyText {
	const breaks = [...note.matchAll(/\n[ \t]*\n/g)].map((match) => ({
		from: match.index,
		to: match.index + match[0].length,
	}));
	const breaksBefore = breaks.filter(({ to }) => to <= part.from);
	const breaksAfter = breaks.filter(({ from }) => from >= part.to);

	const start = breaksBefore[breaksBefore.length - 1 - PARAGRAPHS_BEFORE]?.to ?? 0;
	const end = breaksAfter[PARAGRAPHS_AFTER]?.from ?? note.length;

	return {
		before: note.slice(start, part.from),
		after: note.slice(part.to, end),
	};
}
