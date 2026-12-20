import { EditorView, ViewPlugin, ViewUpdate } from '@codemirror/view';
import { rewriteMessages } from '../ai/chat';
import { askAi } from '../ai/client';
import { touchesAny } from '../rewrite/ai-off';
import { findFinishedPart } from '../rewrite/finished-part';
import { nearbyText } from '../rewrite/nearby-text';
import { Range } from '../rewrite/range';
import { AiAccess, ANSWER_NOT_USED, offRangesIn } from './ai-access';
import {
	acceptForPart,
	changedWordRanges,
	replacePart,
} from './replace-part';
import {
	addSession,
	forgetPending,
	getWriting,
	markGood,
	PartAtAi,
	pickUpPart,
	releasePart,
	writingState,
} from './writing-state';

const PAUSE_MS = 1000;

export function rewriter(ai: AiAccess) {
	return ViewPlugin.define((view) => watchWriting(view, ai));
}

function watchWriting(view: EditorView, ai: AiAccess) {
	let pauseTimer: number | undefined;
	let typingTimer: number | undefined;
	let isClosed = false;
	let nextOrder = 0;

	const waitForPause = () => {
		window.clearTimeout(pauseTimer);
		pauseTimer = window.setTimeout(() => rewriteFinishedParts(false), PAUSE_MS);
	};

	const rewriteAfterThisUpdate = () => {
		window.clearTimeout(typingTimer);
		typingTimer = window.setTimeout(() => rewriteFinishedParts(true));
	};

	const rewriteFinishedParts = (isTyping: boolean) => {
		if (view.composing) return waitForPause();
		const { pending } = view.state.field(writingState);
		if (pending.length === 0) return;
		const off = offRangesIn(ai, view);
		if (pending.some((range) => touchesAny(off, range))) {
			view.dispatch({ effects: forgetPending.of(off) });
		}
		let part = findFinishedPart(getWriting(view.state, isTyping));
		while (part) {
			void rewritePart(part);
			part = findFinishedPart(getWriting(view.state, isTyping));
		}
	};

	const rewritePart = async (part: Range) => {
		const id = crypto.randomUUID();
		const note = view.state.doc.toString();
		const original = note.slice(part.from, part.to);
		view.dispatch({ effects: pickUpPart.of({ id, order: nextOrder++, ...part }) });

		const answer = await askAi(
			ai.getConnection(),
			id,
			rewriteMessages(original, nearbyText(note, part)),
		);
		if (isClosed) return;

		const current = view.state
			.field(writingState)
			.partsAtAi.find((partAtAi) => partAtAi.id === id);
		if (current) view.dispatch({ effects: releasePart.of(id) });
		if (!answer.ok) return ai.showProblem(answer.problem);

		const isUsed = !current || applyAnswer(view, current, original, answer.value.text);
		ai.showProblem(isUsed ? null : ANSWER_NOT_USED);
	};

	return {
		update(update: ViewUpdate) {
			if (update.docChanged || update.selectionSet) waitForPause();
			if (update.docChanged) rewriteAfterThisUpdate();
		},
		destroy() {
			isClosed = true;
			window.clearTimeout(pauseTimer);
			window.clearTimeout(typingTimer);
		},
	};
}

function applyAnswer(
	view: EditorView,
	part: PartAtAi,
	original: string,
	answer: string,
): boolean {
	const text = acceptForPart(view.state, part, original, answer);
	if (text === null) return false;
	if (text === original) {
		view.dispatch({ effects: markGood.of({ from: part.from, to: part.to }) });
		return true;
	}

	const session = addSession.of({
		id: part.id,
		order: part.order,
		from: part.from,
		to: part.from + text.length,
		original,
		changedWords: changedWordRanges(part.from, original, text),
		talk: [],
		isWaiting: false,
		readsWholeNote: false,
		isRecent: true,
	});
	view.dispatch(replacePart(view.state, part, text, session));
	return true;
}
