import { App, FuzzySuggestModal, MarkdownView, Menu } from 'obsidian';
import { loadModels } from '../ai/client';
import { isAiOff, toggleAiOff } from '../rewrite/note';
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
	menu.addItem((item) =>
		item
			.setTitle('AI on')
			.setChecked(settings.isOn)
			.onClick(() => {
				settings.isOn = !settings.isOn;
				void save();
			}),
	);

	const editor = app.workspace.getActiveViewOfType(MarkdownView)?.editor;
	if (editor) {
		menu.addItem((item) =>
			item
				.setTitle('Off for this note')
				.setChecked(isAiOff(editor.getValue()))
				.onClick(() => {
					const { from, to, insert } = toggleAiOff(editor.getValue());
					editor.replaceRange(
						insert,
						editor.offsetToPos(from),
						editor.offsetToPos(to),
					);
				}),
		);
	}

	menu.addSeparator();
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
