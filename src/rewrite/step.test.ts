import { expect, test } from 'vitest';
import { countBack, NOT_VISITED, stepNewer, stepOlder } from './step';

test('counts back from the last session', () => {
	expect(countBack(5, 1)).toBe(4);
	expect(countBack(5, 2)).toBe(3);
	expect(countBack(5, 9)).toBe(0);
});

test('steps one older from the visited session', () => {
	expect(stepOlder(5, NOT_VISITED)).toBe(4);
	expect(stepOlder(5, 4)).toBe(3);
	expect(stepOlder(5, 0)).toBe(0);
});

test('steps newer and stops at the last session', () => {
	expect(stepNewer(5, 1, 2)).toBe(3);
	expect(stepNewer(5, 9, 2)).toBe(4);
	expect(stepNewer(5, 1, NOT_VISITED)).toBe(4);
});
