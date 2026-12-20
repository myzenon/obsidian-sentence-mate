import { EditorView } from '@codemirror/view';
import { App, Editor, FuzzySuggestModal, MarkdownView, Menu } from 'obsidian';
import { loadModels } from '../ai/client';
import {
	isInside,
	isNoteOff,
	moveCursor,
	offSections,
	TextChange,
	toggleNoteOff,
	toggleSectionOff,
} from '../rewrite/ai-off';
import { chooseModel, getConnection, Settings } from './settings';

export interface StatusMenuOptions {
	app: App;
	settings: Settings;
	save: () => Promise<void>;
	showProblem: (problem: string | null) => void;
}

export function openStatusMenu(event: MouseEvent, options: StatusMenuOptions): void {
	const { app, settings, save } = options;
	const pickModel = (model: string) => {
		chooseModel(settings, model);
		void save();
	};

	const menu = new Menu();
	addLabel(menu, 'Writing help');
	menu.addItem((item) =>
		item
			.setTitle('Enable')
			.setChecked(settings.isOn)
			.onClick(() => {
				settings.isOn = !settings.isOn;
				void save();
			}),
	);

	const editor = app.workspace.getActiveViewOfType(MarkdownView)?.editor;
	if (editor) addOffItems(menu, (editor as Editor & { cm: EditorView }).cm);

	menu.addSeparator();
	addLabel(menu, 'Model');
	for (const model of settings.recentModels) {
		menu.addItem((item) =>
			item
				.setTitle(model)
				.setChecked(model === settings.model)
				.onClick(() => pickModel(model)),
		);
	}
	menu.addItem((item) =>
		item.setTitle('More models...').onClick(async () => {
			const models = await loadModels(getConnection(app, settings));
			options.showProblem(models.ok ? null : models.problem);
			if (models.ok) new ModelPicker(app, models.value, pickModel).open();
		}),
	);
	menu.showAtMouseEvent(event);
}

function addLabel(menu: Menu, text: string): void {
	const label = createFragment((fragment) => {
		fragment.createSpan({ cls: 'writer-assistant-menu-label', text });
	});
	menu.addItem((item) => item.setTitle(label).setIsLabel(true));
}

function addOffItems(menu: Menu, view: EditorView): void {
	const note = view.state.doc.toString();
	const { from, to, head } = view.state.selection.main;
	const apply = (changes: TextChange[]) =>
		view.dispatch({ changes, selection: { anchor: moveCursor(head, changes) } });

	menu.addItem((item) =>
		item
			.setTitle('Disable this note')
			.setChecked(isNoteOff(note))
			.onClick(() => apply(toggleNoteOff(note))),
	);
	menu.addItem((item) =>
		item
			.setTitle('Disable this section')
			.setChecked(isInside(offSections(note), { from, to }))
			.onClick(() => apply(toggleSectionOff(note, { from, to }))),
	);
}

class ModelPicker extends FuzzySuggestModal<string> {
	constructor(
		app: App,
		private models: string[],
		private pick: (model: string) => void,
	) {
		super(app);
	}

	getItems(): string[] {
		return this.models;
	}

	getItemText(model: string): string {
		return model;
	}

	onChooseItem(model: string): void {
		this.pick(model);
	}
}
