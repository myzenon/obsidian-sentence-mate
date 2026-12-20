import { expect, test, vi } from 'vitest';
import { DEFAULT_SETTINGS } from './settings';
import { getStatus } from './status';

vi.mock('obsidian', () => ({}));

const on = { ...DEFAULT_SETTINGS, model: 'm' };
const section =
	'a\n%% ai-writing-assistant-off-start %%\nb\n%% ai-writing-assistant-off-end %%';

test('shows whether AI works where the cursor is', () => {
	expect(getStatus(on, null, null)).toEqual({ state: 'on', text: 'm' });
	expect(getStatus(on, null, { text: section, cursor: 0 }).state).toBe('on');
	expect(getStatus(on, 'too slow', { text: section, cursor: 41 })).toEqual({
		state: 'off',
		text: 'Section disabled',
	});
	expect(
		getStatus(on, null, { text: '%% ai-writing-assistant-off %%\na', cursor: 31 }),
	).toEqual({ state: 'off', text: 'Note disabled' });
	expect(getStatus({ ...on, isOn: false }, null, null)).toEqual({
		state: 'off',
		text: '',
	});
});

test('shows a problem in red only when AI cannot work', () => {
	expect(getStatus(on, 'limit reached', null).state).toBe('problem');
	expect(getStatus({ ...on, model: '' }, null, null).state).toBe('problem');
	expect(getStatus(on, 'answer not used', null).state).toBe('on');
});
