import { EditorView } from '@codemirror/view';
import { keysWithNumber } from '../rewrite/vim-number';
import { goBack, goNewer } from './go-to-session';

interface Vim {
	defineAction(
		name: string,
		action: (cm: { cm6: EditorView }, args: { repeat?: number; steps?: number }) => void,
	): void;
	mapCommand(
		keys: string,
		type: 'action',
		name: string,
		args: { steps?: number },
		extra: { context: 'normal' },
	): void;
	unmap(keys: string, context: 'normal'): void;
}

export interface VimKeys {
	older: string;
	newer: string;
}

export function mapVimKeys(keys: VimKeys): () => void {
	const vim = (window as { CodeMirrorAdapter?: { Vim?: Vim } }).CodeMirrorAdapter
		?.Vim;
	if (!vim) return () => {};

	const mapped: string[] = [];
	const map = (keys: string, name: string, args: { steps?: number }) => {
		vim.mapCommand(keys, 'action', name, args, { context: 'normal' });
		mapped.push(keys);
	};
	const go = { older: goBack, newer: goNewer };
	for (const direction of ['older', 'newer'] as const) {
		if (!keys[direction]) continue;
		const name = `writerAssistant-${direction}`;
		vim.defineAction(name, ({ cm6 }, { steps, repeat }) =>
			go[direction](cm6, steps ?? repeat ?? 1),
		);
		map(keys[direction], name, {});
		for (const numbered of keysWithNumber(keys[direction])) {
			map(numbered.keys, name, { steps: numbered.steps });
		}
	}
	return () => mapped.forEach((key) => vim.unmap(key, 'normal'));
}
