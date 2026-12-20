import { expect, test } from 'vitest';
import { acceptAnswer } from './answer';

test('accepts a better version of the same sentence', () => {
	expect(
		acceptAnswer(
			'the system needs to support multiple user usage, e.g like 1000 users in the same time',
			'The system needs to support multiple users, e.g. 1000 users at the same time.',
			true,
		),
	).toBe('The system needs to support multiple users, e.g. 1000 users at the same time.');
});

test('keeps the original ending', () => {
	expect(acceptAnswer('it work fine now,', 'It works fine now.', true)).toBe(
		'It works fine now,',
	);
});

test('adds an ending only where one can be added', () => {
	expect(acceptAnswer('Overveiw', 'Overview.', false)).toBe('Overview');
	expect(acceptAnswer('it work fine', 'It works fine.', true)).toBe(
		'It works fine.',
	);
});

test.each([
	['extra sentences', 'it work fine.', 'It works fine. It is also fast.'],
	['several lines', 'it work fine.', 'It works\nfine.'],
	['a much longer answer', 'it work fine.', `It works ${'very '.repeat(20)}well.`],
	['an empty answer', 'it work fine.', ' '],
	['changed inline code', 'call `getUser()` first.', 'Call `getUsers()` first.'],
	['a changed function name', 'call getUser() first.', 'Call get user first.'],
	['a changed path', 'open src/main.ts first.', 'Open src/index.ts first.'],
	['a changed link', 'see [[My Note]] first.', 'See [[My note]] first.'],
	['a changed web address', 'see https://a.dev/x first.', 'See https://a.dev/y first.'],
	['a changed flag', 'run it with --force now.', 'Run it with force now.'],
])('refuses %s', (_name, original, answer) => {
	expect(acceptAnswer(original, answer, true)).toBeNull();
});
