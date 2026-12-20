import { protectedPieces } from './protected-text';

const ENDING = /[.!?,;:]*$/;
const SENTENCE_END = /[.!?]+(?=\s+\S)/g;

export function acceptAnswer(
	original: string,
	answer: string,
	canAddEnding: boolean,
): string | null {
	const trimmed = answer.trim();
	const text =
		canAddEnding && endingOf(original) === ''
			? trimmed
			: trimmed.replace(ENDING, '') + endingOf(original);

	const isAcceptable =
		trimmed !== '' &&
		!text.includes('\n') &&
		countSentences(text) <= countSentences(original) &&
		countWords(text) <= countWords(original) * 1.5 + 5 &&
		sameItems(protectedPieces(original), protectedPieces(text));
	return isAcceptable ? text : null;
}

function endingOf(text: string): string {
	return ENDING.exec(text)?.[0] ?? '';
}

function countSentences(text: string): number {
	const withoutAbbreviations = text.replace(/\b(?:e\.g|i\.e|etc|vs)\./gi, '');
	return (withoutAbbreviations.match(SENTENCE_END)?.length ?? 0) + 1;
}

function countWords(text: string): number {
	return text.split(/\s+/).filter(Boolean).length;
}

function sameItems(a: string[], b: string[]): boolean {
	return a.length === b.length && a.every((item, index) => item === b[index]);
}
