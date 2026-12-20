import { expect, test } from 'vitest';
import { wordChanges } from './word-changes';

function apply(original: string, rewritten: string): string {
	return wordChanges(original, rewritten).reduceRight(
		(text, { from, to, after }) => text.slice(0, from) + after + text.slice(to),
		original,
	);
}

test('finds nothing in the same text', () => {
	expect(wordChanges('It works.', 'It works.')).toEqual([]);
});

test('finds only the changed words', () => {
	expect(
		wordChanges('She go to the office.', 'She went to the office.'),
	).toEqual([{ from: 4, to: 6, before: 'go', after: 'went' }]);
});

test('joins changed words that stand next to each other', () => {
	expect(wordChanges('he brow it', 'she blows it').length).toBe(1);
});

test('shows a removed word on the word before it', () => {
	const [change] = wordChanges('a tool like for notes', 'a tool for notes');
	expect(change?.after.trim()).not.toBe('');
});

test.each([
	['the system needs to support multiple user usage, e.g like 1000 users in the same time', 'The system needs to support many concurrent users, e.g. 1000.'],
	['a b', 'b'],
	['b', 'a b c'],
	['one two three', 'four'],
])('turns %j into %j', (original, rewritten) => {
	expect(apply(original, rewritten)).toBe(rewritten);
});
