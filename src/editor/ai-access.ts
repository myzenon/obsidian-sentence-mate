import { EditorView } from '@codemirror/view';
import { Editor, editorInfoField } from 'obsidian';
import { Connection } from '../ai/client';
import { isInside, offRanges } from '../rewrite/ai-off';
import { Range } from '../rewrite/range';

export const ANSWER_NOT_USED = 'answer not used';

export interface AiAccess {
	isOn: () => boolean;
	getConnection: () => Connection;
	showProblem: (problem: string | null) => void;
}

export function offRangesIn(ai: AiAccess, view: EditorView): Range[] {
	const everything = [{ from: 0, to: view.state.doc.length }];
	if (!ai.isOn()) return everything;

	const noteView = viewOfNote(view);
	if (noteView === view) return offRanges(view.state.doc.toString());
	const cell = noteView.posAtDOM(view.dom);
	const isCellOff = isInside(offRanges(noteView.state.doc.toString()), {
		from: cell,
		to: cell,
	});
	return isCellOff ? everything : [];
}

function viewOfNote(tableCellOrNote: EditorView): EditorView {
	const info = tableCellOrNote.state.field(editorInfoField, false);
	if (!info?.editor) return tableCellOrNote;
	return (info.editor as Editor & { cm: EditorView }).cm;
}
