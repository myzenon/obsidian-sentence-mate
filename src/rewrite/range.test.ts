import { expect, test } from 'vitest';
import { removeRange } from './range';

test('keeps ranges the removed one does not touch', () => {
	const earlier = { from: 0, to: 5 };
	expect(removeRange([earlier, { from: 10, to: 20 }], { from: 10, to: 20 })).toEqual(
		[earlier],
	);
});

test('keeps what is left on both sides', () => {
	expect(removeRange([{ from: 0, to: 20 }], { from: 5, to: 10 })).toEqual([
		{ from: 0, to: 5 },
		{ from: 10, to: 20 },
	]);
});
