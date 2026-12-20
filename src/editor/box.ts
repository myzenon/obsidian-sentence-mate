import { Extension } from '@codemirror/state';
import { EditorView, showTooltip, TooltipView } from '@codemirror/view';
import { AiAccess } from './ai-access';
import { isRevert, revert, talkToAi } from './talk';
import {
	closeBox,
	coloredSessions,
	findSession,
	openBox,
	returnToNote,
	writingState,
} from './writing-state';

const HOVER_MS = 250;
const LEAVE_MS = 400;
const GAP_PX = 10;

export function box(ai: AiAccess): Extension {
	const hover = hoverTimers();
	const create = (view: EditorView) => createBox(view, ai, hover);

	return [
		showTooltip.compute([writingState], (state) => {
			const { box: open } = state.field(writingState);
			const session = open && findSession(state, open.sessionId);
			return session ? { pos: session.from, create } : null;
		}),
		EditorView.domEventHandlers({
			mouseover(event, view) {
				if (!isChangedWord(event.target)) return;
				const word = event.target as HTMLElement;
				hover.enter(() => openByMouse(view, word));
			},
			mouseout(event, view) {
				if (isChangedWord(event.target)) hover.leave(() => closeByMouse(view));
			},
		}),
	];
}

function isChangedWord(target: EventTarget | null): boolean {
	return (
		(target as HTMLElement | null)?.closest?.('.writer-assistant-changed') != null
	);
}

function hoverTimers() {
	let timer: number | undefined;
	const after = (delay: number) => (action: () => void) => {
		window.clearTimeout(timer);
		timer = window.setTimeout(action, delay);
	};
	return {
		enter: after(HOVER_MS),
		leave: after(LEAVE_MS),
		stay: () => window.clearTimeout(timer),
	};
}

function openByMouse(view: EditorView, word: HTMLElement): void {
	if (!word.isConnected) return;
	const state = view.state.field(writingState);
	const pos = view.posAtDOM(word);
	const session = coloredSessions(state).find(
		({ from, to }) => from <= pos && pos < to,
	);
	if (state.box || !session) return;
	view.dispatch({
		effects: openBox.of({ sessionId: session.id, takesFocus: false }),
	});
}

function closeByMouse(view: EditorView): void {
	const { box: open } = view.state.field(writingState);
	const input = view.dom.querySelector<HTMLInputElement>(
		'.writer-assistant-box input',
	);
	const isInUse = input?.matches(':focus') || input?.value;
	if (open && !open.takesFocus && !isInUse) {
		view.dispatch({ effects: closeBox.of(null) });
	}
}

function createBox(
	view: EditorView,
	ai: AiAccess,
	hover: ReturnType<typeof hoverTimers>,
): TooltipView {
	const dom = createDiv({ cls: 'writer-assistant-box' });
	const original = dom.createDiv({ cls: 'writer-assistant-original' });
	const talk = dom.createDiv({ cls: 'writer-assistant-talk' });
	const input = dom.createEl('input', {
		type: 'text',
		placeholder: 'Tell AI why, ask, or type revert',
	});
	let shownId = '';

	const openSession = () => {
		const { box: open } = view.state.field(writingState);
		return open ? findSession(view.state, open.sessionId) : undefined;
	};

	const show = () => {
		const session = openSession();
		if (!session) return;
		original.setText(`You wrote: ${session.original}`);
		talk.empty();
		for (const { from, text } of session.talk) {
			talk.createDiv({
				cls: `writer-assistant-from-${from}`,
				text: from === 'ai' ? `AI: ${text}` : text,
			});
		}
		if (session.isWaiting) {
			talk
				.createDiv({ text: 'AI: Thinking' })
				.createSpan({ cls: 'writer-assistant-spinner' });
		}
		talk.scrollTop = talk.scrollHeight;

		if (session.id !== shownId) {
			shownId = session.id;
			input.value = '';
			if (view.state.field(writingState).box?.takesFocus) {
				window.setTimeout(() => input.focus());
			}
		}
	};

	input.addEventListener('keydown', (event) => {
		event.stopPropagation();
		if (event.isComposing) return;
		if (event.key === 'Escape') {
			event.preventDefault();
			returnToNote(view);
		}
		if (event.key === 'Enter') {
			event.preventDefault();
			const session = openSession();
			const message = input.value.trim();
			if (!session || session.isWaiting || message === '') return;
			input.value = '';
			if (isRevert(message)) revert(view, session);
			else void talkToAi(view, ai, session.id, message);
		}
	});
	dom.addEventListener('mouseenter', hover.stay);
	dom.addEventListener('mouseleave', () => hover.leave(() => closeByMouse(view)));

	show();
	const aroundSentence = (pos: number) => {
		const session = openSession();
		const start = view.coordsAtPos(session?.from ?? pos, 1);
		const end = view.coordsAtPos(session?.to ?? pos, -1);
		const first = start ?? end ?? view.contentDOM.getBoundingClientRect();
		return {
			left: first.left,
			right: first.right,
			top: first.top,
			bottom: (end ?? first).bottom,
		};
	};

	return {
		dom,
		update: show,
		getCoords: aroundSentence,
		offset: { x: 0, y: GAP_PX },
	};
}
