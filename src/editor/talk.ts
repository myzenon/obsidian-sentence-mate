import { EditorView } from '@codemirror/view';
import { readTalkAnswer, TalkLine, talkMessages } from '../ai/chat';
import { askAi } from '../ai/client';
import { touchesAny } from '../rewrite/ai-off';
import { nearbyText, wholeNoteText } from '../rewrite/nearby-text';
import { AiAccess, offRangesIn } from './ai-access';
import {
	acceptForPart,
	changedWordRanges,
	replacePart,
} from './replace-part';
import {
	findSession,
	returnToNote,
	Session,
	updateSession,
} from './writing-state';

export function isRevert(message: string): boolean {
	return /^(revert|undo)[.!]?$/i.test(message);
}

export function revert(view: EditorView, session: Session): void {
	setText(view, session, session.original, {});
	returnToNote(view);
}

export async function talkToAi(
	view: EditorView,
	ai: AiAccess,
	id: string,
	message: string,
): Promise<void> {
	say(view, id, { from: 'writer', text: message }, true);
	const asked = findSession(view.state, id);
	if (!asked) return;
	if (touchesAny(offRangesIn(ai, view), asked)) {
		say(view, id, { from: 'ai', text: 'AI is off here.' }, false);
		return;
	}
	const sentText = view.state.sliceDoc(asked.from, asked.to);

	const answer = await askAboutSession(view, ai, asked, sentText);
	ai.showProblem(answer.ok ? null : answer.problem);
	const session = findSession(view.state, id);
	if (!session) return;
	if (!answer.ok) {
		say(view, id, { from: 'ai', text: `No answer: ${answer.problem}.` }, false);
		return;
	}

	const { part, reply } = answer.value;
	if (part === null) {
		say(view, id, { from: 'ai', text: reply || 'I have nothing to add.' }, false);
		return;
	}

	const isEdited = view.state.sliceDoc(session.from, session.to) !== sentText;
	const text = isEdited
		? null
		: acceptForPart(view.state, session, session.original, part);
	if (text === null) {
		const reason = isEdited
			? 'You changed the text while I was working, so I left it alone.'
			: 'My new text added too much or changed code, so I left yours alone.';
		say(view, id, { from: 'ai', text: reason }, false);
		return;
	}
	setText(view, session, text, {
		talk: [...session.talk, { from: 'ai', text: reply || 'Done.' }],
		isWaiting: false,
	});
}

async function askAboutSession(
	view: EditorView,
	ai: AiAccess,
	session: Session,
	current: string,
) {
	const ask = async (readsWholeNote: boolean) => {
		const note = view.state.doc.toString();
		const part = findSession(view.state, session.id) ?? session;
		const around = readsWholeNote
			? wholeNoteText(note, part)
			: nearbyText(note, part);
		const answer = await askAi(
			ai.getConnection(),
			session.id,
			talkMessages(session.original, current, around, session.talk),
		);
		return answer.ok
			? { ok: true as const, value: readTalkAnswer(answer.value.text) }
			: answer;
	};

	const answer = await ask(session.readsWholeNote);
	if (!answer.ok || !answer.value.wantsWholeNote || session.readsWholeNote) {
		return answer;
	}
	view.dispatch({
		effects: updateSession.of({ id: session.id, readsWholeNote: true }),
	});
	return ask(true);
}

function say(
	view: EditorView,
	id: string,
	line: TalkLine,
	isWaiting: boolean,
): void {
	const talk = findSession(view.state, id)?.talk ?? [];
	view.dispatch({
		effects: updateSession.of({ id, talk: [...talk, line], isWaiting }),
	});
}

function setText(
	view: EditorView,
	session: Session,
	text: string,
	update: Partial<Session>,
): void {
	const changed = updateSession.of({
		...update,
		id: session.id,
		from: session.from,
		to: session.from + text.length,
		changedWords: changedWordRanges(session.from, session.original, text),
	});
	view.dispatch(replacePart(view.state, session, text, changed));
}
