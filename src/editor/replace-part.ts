import { isolateHistory } from '@codemirror/commands';
import { EditorState, StateEffect, TransactionSpec } from '@codemirror/state';
import { acceptAnswer } from '../rewrite/answer';
import { linePrefix } from '../rewrite/note';
import { Range } from '../rewrite/range';
import { wordChanges } from '../rewrite/word-changes';

export function acceptForPart(
	state: EditorState,
	part: Range,
	original: string,
	answer: string,
): string | null {
	const line = state.doc.lineAt(part.from);
	const sentenceGoesOn = state.sliceDoc(part.to, line.to).trim() !== '';
	const canAddEnding = !sentenceGoesOn && linePrefix(line.text) === '';
	return acceptAnswer(original, answer, canAddEnding);
}

export function replacePart(
	state: EditorState,
	part: Range,
	text: string,
	effect: StateEffect<unknown>,
): TransactionSpec {
	const current = state.sliceDoc(part.from, part.to);
	return {
		changes: wordChanges(current, text).map(({ from, to, after }) => ({
			from: part.from + from,
			to: part.from + to,
			insert: after,
		})),
		effects: effect,
		annotations: isolateHistory.of('full'),
	};
}

export function changedWordRanges(
	start: number,
	original: string,
	text: string,
): Range[] {
	let shift = start;
	return wordChanges(original, text).map(({ from, before, after }) => {
		const wordStart = from + shift;
		shift += after.length - before.length;
		return { from: wordStart, to: wordStart + after.trimEnd().length };
	});
}
