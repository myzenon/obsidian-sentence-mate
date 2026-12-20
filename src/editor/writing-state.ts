import {
	EditorState,
	StateEffect,
	StateField,
	Text,
	Transaction,
} from '@codemirror/state';
import { Decoration, DecorationSet, EditorView } from '@codemirror/view';
import { TalkLine } from '../ai/chat';
import { mergeRanges, Range, removeRange } from '../rewrite/range';

export interface Session extends Range {
	id: string;
	order: number;
	original: string;
	changedWords: Range[];
	talk: TalkLine[];
	isWaiting: boolean;
	readsWholeNote: boolean;
	isRecent: boolean;
}

export interface PartAtAi extends Range {
	id: string;
	order: number;
}

export interface OpenBox {
	sessionId: string;
	takesFocus: boolean;
}

interface WritingState {
	pending: Range[];
	partsAtAi: PartAtAi[];
	goodParts: Range[];
	sessions: Session[];
	visitedId: string | null;
	box: OpenBox | null;
}

export const pickUpPart = StateEffect.define<PartAtAi>();
export const releasePart = StateEffect.define<string>();
export const markGood = StateEffect.define<Range>();
export const forgetPending = StateEffect.define<Range[]>();
export const addSession = StateEffect.define<Session>();
export const updateSession = StateEffect.define<
	Partial<Session> & { id: string }
>();
export const openBox = StateEffect.define<OpenBox>();
export const closeBox = StateEffect.define<null>();

const processing = Decoration.mark({ class: 'writer-assistant-processing' });
const goodPart = Decoration.mark({ class: 'writer-assistant-good' });
const changedWord = Decoration.mark({ class: 'writer-assistant-changed' });

export const writingState = StateField.define<WritingState>({
	create: () => ({
		pending: [],
		partsAtAi: [],
		goodParts: [],
		sessions: [],
		visitedId: null,
		box: null,
	}),
	update(state, transaction) {
		const followed = followTransaction(state, transaction);
		const next = transaction.effects.reduce(applyEffect, followed);
		return { ...next, pending: withoutBlanks(next.pending, transaction.newDoc) };
	},
	provide: (field) => [
		EditorView.decorations.from(field, colorChangedWords),
		EditorView.decorations.from(field, ({ partsAtAi }) =>
			Decoration.set(
				partsAtAi.map(({ from, to }) => processing.range(from, to)),
				true,
			),
		),
		EditorView.decorations.from(field, ({ goodParts }) =>
			Decoration.set(
				goodParts.map(({ from, to }) => goodPart.range(from, to)),
				true,
			),
		),
	],
});

export function returnToNote(view: EditorView): void {
	view.dispatch({ effects: closeBox.of(null), scrollIntoView: true });
	view.focus();
}

export function getWriting(state: EditorState, isTyping: boolean) {
	const { pending, sessions, partsAtAi } = state.field(writingState);
	return {
		note: state.doc.toString(),
		cursor: state.selection.main.head,
		pending,
		settled: [...sessions, ...partsAtAi],
		isTyping,
	};
}

export function findSession(state: EditorState, id: string): Session | undefined {
	return state.field(writingState).sessions.find((session) => session.id === id);
}

export function coloredSessions({
	sessions,
	visitedId,
}: WritingState): Session[] {
	const visited = sessions.find(({ id }) => id === visitedId);
	return visited ? [visited] : sessions.filter(({ isRecent }) => isRecent);
}

function colorChangedWords(state: WritingState): DecorationSet {
	return Decoration.set(
		coloredSessions(state)
			.flatMap(({ changedWords }) => changedWords)
			.filter(({ from, to }) => to > from)
			.map(({ from, to }) => changedWord.range(from, to)),
		true,
	);
}

function followTransaction(
	state: WritingState,
	transaction: Transaction,
): WritingState {
	const isTyping = transaction.isUserEvent('input');
	const leavesBox = isTyping || transaction.isUserEvent('select.pointer');
	const moved = {
		...state,
		box: leavesBox ? null : state.box,
		visitedId: leavesBox ? null : state.visitedId,
	};
	if (!transaction.docChanged) return moved;

	const typed = transaction.isUserEvent('input.type')
		? typedRanges(transaction, state.sessions)
		: [];
	return {
		...moved,
		pending: mergeRanges([...mapRanges(state.pending, transaction), ...typed]),
		partsAtAi: state.partsAtAi.flatMap((part) => followPart(part, transaction)),
		goodParts: state.goodParts.flatMap((part) => followPart(part, transaction)),
		sessions: mapRanges(state.sessions, transaction).map((session) => ({
			...session,
			changedWords: isUndoOrRedo(transaction)
				? []
				: mapRanges(session.changedWords, transaction),
		})),
	};
}

function applyEffect(
	state: WritingState,
	effect: StateEffect<unknown>,
): WritingState {
	if (effect.is(pickUpPart)) {
		const part = effect.value;
		const shown = state.partsAtAi.length > 0 ? state : clearResults(state);
		return {
			...shown,
			partsAtAi: [...state.partsAtAi, part],
			pending: removeRange(state.pending, part),
		};
	}
	if (effect.is(releasePart)) {
		return {
			...state,
			partsAtAi: state.partsAtAi.filter(({ id }) => id !== effect.value),
		};
	}
	if (effect.is(markGood)) {
		return { ...state, goodParts: [...state.goodParts, effect.value] };
	}
	if (effect.is(forgetPending)) {
		return { ...state, pending: effect.value.reduce(removeRange, state.pending) };
	}
	if (effect.is(addSession)) {
		return {
			...state,
			sessions: [...state.sessions, effect.value].sort(
				(a, b) => a.order - b.order,
			),
		};
	}
	if (effect.is(updateSession)) {
		const update = effect.value;
		return {
			...state,
			sessions: state.sessions.map((session) =>
				session.id === update.id ? { ...session, ...update } : session,
			),
		};
	}
	if (effect.is(openBox)) {
		return { ...state, box: effect.value, visitedId: effect.value.sessionId };
	}
	if (effect.is(closeBox)) return { ...state, box: null };
	return state;
}

function withoutBlanks(ranges: Range[], note: Text): Range[] {
	return ranges.filter(({ from, to }) => note.sliceString(from, to).trim() !== '');
}

function clearResults(state: WritingState): WritingState {
	return {
		...state,
		goodParts: [],
		sessions: state.sessions.map((session) => ({ ...session, isRecent: false })),
	};
}

function followPart<T extends Range>(
	part: T,
	{ changes, startState }: Transaction,
): T[] {
	const isEnded = /[.!?,;:]/.test(startState.sliceDoc(part.to - 1, part.to));
	let isTouched = false;
	changes.iterChanges((from, to) => {
		const isAppended = from === part.to && isEnded;
		if (from <= part.to && to >= part.from && !isAppended && to !== part.from) {
			isTouched = true;
		}
	});
	if (isTouched) return [];
	const from = changes.mapPos(part.from, 1);
	return [{ ...part, from, to: changes.mapPos(part.to, -1) }];
}

function isUndoOrRedo(transaction: Transaction): boolean {
	return transaction.isUserEvent('undo') || transaction.isUserEvent('redo');
}

function typedRanges(transaction: Transaction, sessions: Session[]): Range[] {
	const typed: Range[] = [];
	transaction.changes.iterChanges((fromA, toA, fromB, toB) => {
		const isInsideSession = sessions.some(
			({ from, to }) => fromA > from && toA < to,
		);
		if (!isInsideSession && toB > fromB) typed.push({ from: fromB, to: toB });
	});
	return typed;
}

function mapRanges<T extends Range>(ranges: T[], { changes }: Transaction): T[] {
	return ranges.map((range) => {
		const from = changes.mapPos(range.from, 1);
		return { ...range, from, to: Math.max(from, changes.mapPos(range.to, -1)) };
	});
}
