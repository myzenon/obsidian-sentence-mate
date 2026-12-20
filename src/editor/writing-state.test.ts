import { EditorState } from '@codemirror/state';
import { expect, test } from 'vitest';
import { findFinishedPart } from '../rewrite/finished-part';
import {
	addSession,
	getWriting,
	markGood,
	pickUpPart,
	releasePart,
	Session,
	writingState,
} from './writing-state';

const MORE_THAN_ANY_NOTE_HAS = 50;

function noteWith(text: string): EditorState {
	return EditorState.create({ doc: text, extensions: writingState });
}

function typeAt(state: EditorState, at: number, text: string, cursor?: number) {
	return state.update({
		changes: { from: at, insert: text },
		selection: { anchor: cursor ?? at + text.length },
		userEvent: 'input.type',
	}).state;
}

function pickUpAll(start: EditorState): { parts: string[]; state: EditorState } {
	let state = start;
	const parts: string[] = [];
	let part = findFinishedPart(getWriting(state, false));
	while (part && parts.length < MORE_THAN_ANY_NOTE_HAS) {
		parts.push(state.sliceDoc(part.from, part.to));
		const effects = pickUpPart.of({ id: `${parts.length}`, order: parts.length, ...part });
		state = state.update({ effects }).state;
		part = findFinishedPart(getWriting(state, false));
	}
	return { parts, state };
}

test('picks up every finished line once', () => {
	const text = 'it work fine.\nShe go home\n\nhe say it work, so';
	expect(pickUpAll(typeAt(noteWith(''), 0, text)).parts).toEqual([
		'it work fine.',
		'She go home',
		'he say it work,',
	]);
});

test('ends after spaces typed at the end of an old line', () => {
	expect(pickUpAll(typeAt(noteWith('It works fine.'), 14, '   ')).parts).toEqual([]);
});

test('ends with the cursor in the middle of a line', () => {
	const typed = typeAt(noteWith('old text stays.'), 0, 'it work fine now, and ');
	expect(pickUpAll(typed).parts).toEqual(['it work fine now,']);
});

test('remembers an unfinished earlier line when a later one is picked up', () => {
	const first = typeAt(noteWith('\n'), 0, 'she go to the');
	const both = typeAt(first, 14, 'it work fine.', 13);
	const { parts, state } = pickUpAll(both);
	expect(parts).toEqual(['it work fine.']);
	expect(pickUpAll(typeAt(state, 13, ' office.')).parts).toEqual([
		'she go to the office.',
	]);
});

test('keeps sessions in writing order when a later answer arrives first', () => {
	const session = (id: string, order: number, from: number): Session => ({
		id,
		order,
		from,
		to: from + 1,
		original: '',
		changedWords: [],
		talk: [],
		isWaiting: false,
		readsWholeNote: false,
		isRecent: true,
	});
	const state = noteWith('abc').update({
		effects: [addSession.of(session('b', 2, 1)), addSession.of(session('a', 1, 0))],
	}).state;
	expect(state.field(writingState).sessions.map(({ id }) => id)).toEqual(['a', 'b']);
});

test('shows a good part until it is edited or the next part starts', () => {
	const good = noteWith('It works fine.').update({
		effects: markGood.of({ from: 0, to: 14 }),
	}).state;
	const goodParts = (state: EditorState) => state.field(writingState).goodParts;
	const next = pickUpPart.of({ id: 'next', order: 1, from: 15, to: 20 });

	expect(goodParts(typeAt(good, 14, ' More'))).toEqual([{ from: 0, to: 14 }]);
	expect(goodParts(typeAt(good, 3, 'x'))).toEqual([]);
	expect(
		goodParts(typeAt(good, 14, ' More text').update({ effects: next }).state),
	).toEqual([]);
});

test('does not send a part again after its answer came back', () => {
	const typed = typeAt(noteWith('It works.'), 9, ' This is fine too. ');
	const { parts, state } = pickUpAll(typed);
	expect(parts).toEqual(['This is fine too.']);

	const answered = state.update({ effects: releasePart.of('1') }).state;
	expect(pickUpAll(answered).parts).toEqual([]);
	const end = answered.doc.length;
	expect(pickUpAll(typeAt(answered, end, 'he say it work.')).parts).toEqual([
		'he say it work.',
	]);
});

test.each(['## Goal', '- Goal', '> Goal', '- [ ] Goal'])(
	'does not send "%s" again after AI found it good',
	(line) => {
		const { parts, state } = pickUpAll(typeAt(noteWith('\n'), 0, line, line.length + 1));
		expect(parts).toEqual(['Goal']);

		const answered = state.update({ effects: releasePart.of('1') }).state;
		expect(pickUpAll(answered).parts).toEqual([]);
	},
);
