import { expect, test } from 'vitest';
import { keysWithNumber } from './vim-number';

test('puts the number between the leader and the last key', () => {
	expect(keysWithNumber('\\w')[1]).toEqual({ keys: '\\2w', steps: 2 });
	expect(keysWithNumber('\\<CR>')[2]).toEqual({ keys: '\\3<CR>', steps: 3 });
});

test('has no place for a number in a single key', () => {
	expect(keysWithNumber('w')).toEqual([]);
	expect(keysWithNumber('')).toEqual([]);
});
