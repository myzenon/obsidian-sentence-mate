import { EditorView } from '@codemirror/view';
import { countBack, stepNewer, stepOlder } from '../rewrite/step';
import { openBox, writingState } from './writing-state';

const SCROLL_MARGIN_PX = 60;

type PickIndex = (count: number, visited: number) => number;

export function goBack(view: EditorView, steps: number): void {
	goTo(view, (count) => countBack(count, steps));
}

export function goOlder(view: EditorView): void {
	goTo(view, stepOlder);
}

export function goNewer(view: EditorView, steps: number): void {
	goTo(view, (count, visited) => stepNewer(count, steps, visited));
}

function goTo(view: EditorView, pickIndex: PickIndex): void {
	const { sessions, visitedId } = view.state.field(writingState);
	const existing = sessions.filter(({ from, to }) => to > from);
	const visited = existing.findIndex(({ id }) => id === visitedId);
	const session = existing[pickIndex(existing.length, visited)];
	if (!session) return;

	view.dispatch({
		effects: [
			openBox.of({ sessionId: session.id, takesFocus: true }),
			EditorView.scrollIntoView(session.from, { yMargin: SCROLL_MARGIN_PX }),
		],
	});
}
