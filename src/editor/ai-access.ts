import { EditorState } from '@codemirror/state';
import { editorInfoField } from 'obsidian';
import { Connection } from '../ai/client';
import { isAiOff } from '../rewrite/note';

export interface AiAccess {
	isOn: () => boolean;
	getConnection: () => Connection;
	showProblem: (problem: string | null) => void;
}

export function canUseAi(ai: AiAccess, state: EditorState): boolean {
	return ai.isOn() && !isAiOff(state.doc.toString()) && !isAiOff(wholeNote(state));
}

function wholeNote(tableCellOrNote: EditorState): string {
	return tableCellOrNote.field(editorInfoField, false)?.editor?.getValue() ?? '';
}
