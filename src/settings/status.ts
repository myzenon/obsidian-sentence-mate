import { NO_MODEL } from '../ai/client';
import { ANSWER_NOT_USED } from '../editor/ai-access';
import { isInside, isNoteOff, offSections } from '../rewrite/ai-off';
import { Settings } from './settings';

export interface Status {
	state: 'on' | 'off' | 'problem';
	text: string;
}

export interface OpenNote {
	text: string;
	cursor: number;
}

export function getStatus(
	{ isOn, model }: Settings,
	problem: string | null,
	note: OpenNote | null,
): Status {
	if (!isOn) return { state: 'off', text: '' };
	if (note && isNoteOff(note.text)) return { state: 'off', text: 'Note disabled' };
	if (note && isInside(offSections(note.text), { from: note.cursor, to: note.cursor })) {
		return { state: 'off', text: 'Section disabled' };
	}
	if (!model) return { state: 'problem', text: NO_MODEL };
	if (problem === null) return { state: 'on', text: model };
	return { state: problem === ANSWER_NOT_USED ? 'on' : 'problem', text: problem };
}
