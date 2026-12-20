import { expect, test } from 'vitest';
import {
	describeTokens,
	problemOfStatus,
	readAnswer,
	readModels,
	readTalkAnswer,
	rewriteMessages,
} from './chat';

test('marks the part inside the text around it', () => {
	const messages = rewriteMessages('it work,', { before: 'Hi. ', after: ' but' });
	expect(messages[1]?.content).toBe(
		'<note>\nHi. <part>it work,</part> but\n</note>',
	);
});

test('reads the answer, with or without tags', () => {
	const body = (content: string) => ({ choices: [{ message: { content } }] });
	expect(readAnswer(body(' It works. '))).toBe('It works.');
	expect(readAnswer(body('<part>It works.</part>'))).toBe('It works.');
	expect(readAnswer({ error: 'x' })).toBeNull();
	expect(readAnswer(null)).toBeNull();
});

test('lists only models that write text', () => {
	const data = [
		{ id: 'a', type: 'chat' },
		{ id: 'b', type: 'embedding' },
		{ id: 'c' },
	];
	expect(readModels({ data })).toEqual(['a', 'c']);
	expect(readModels({})).toEqual([]);
});

test('names the problem of a failed request', () => {
	expect(problemOfStatus(200)).toBeNull();
	expect(problemOfStatus(401)).toBe('key refused');
	expect(problemOfStatus(429)).toBe('limit reached');
	expect(problemOfStatus(500)).toBe('error 500');
});

test('reads a talk answer', () => {
	expect(
		readTalkAnswer('```json\n{"part": "It works.", "reply": "Fixed."}\n```'),
	).toEqual({ part: 'It works.', reply: 'Fixed.', wantsWholeNote: false });
	expect(readTalkAnswer('{"part": null, "reply": "", "wholeNote": true}')).toEqual(
		{ part: null, reply: '', wantsWholeNote: true },
	);
	expect(readTalkAnswer('Because it is plural.')).toEqual({
		part: null,
		reply: 'Because it is plural.',
		wantsWholeNote: false,
	});
});

test('describes the tokens a request used', () => {
	const usage = { prompt_tokens: 300, completion_tokens: 80 };
	expect(
		describeTokens({
			usage: { ...usage, completion_tokens_details: { reasoning_tokens: 60 } },
		}),
	).toBe('Tokens: 300 sent, 80 received (60 for thinking).');
	expect(describeTokens({ usage })).toBe(
		'Tokens: 300 sent, 80 received (thinking not reported).',
	);
	expect(describeTokens({})).toBe('The provider did not report tokens.');
});
