import { App, PluginSettingTab, Setting } from 'obsidian';
import { askAi, loadModels } from '../ai/client';
import type WriterAssistantPlugin from '../main';
import {
	chooseModel,
	getConnection,
	OPENCODE_GO_ADDRESS,
	saveKey,
	Settings,
} from './settings';

export class SettingsPage extends PluginSettingTab {
	constructor(
		app: App,
		private plugin: WriterAssistantPlugin,
	) {
		super(app, plugin);
	}

	display(): void {
		showSettings(this.containerEl, this.app, this.plugin.settings, () =>
			this.plugin.saveSettings(),
		);
	}
}

function showSettings(
	container: HTMLElement,
	app: App,
	settings: Settings,
	save: () => Promise<void>,
): void {
	container.empty();
	const redraw = () => showSettings(container, app, settings, save);

	new Setting(container)
		.setName('AI provider')
		.setDesc('Custom works with any address that accepts the OpenAI format.')
		.addDropdown((dropdown) =>
			dropdown
				.addOption('opencode-go', 'OpenCode Go')
				.addOption('custom', 'Custom')
				.setValue(settings.provider)
				.onChange(async (value) => {
					settings.provider = value as Settings['provider'];
					await save();
					redraw();
				}),
		);

	new Setting(container).setName('Address').addText((text) => {
		const isCustom = settings.provider === 'custom';
		text
			.setPlaceholder('http://localhost:11434/v1')
			.setValue(isCustom ? settings.customAddress : OPENCODE_GO_ADDRESS)
			.setDisabled(!isCustom)
			.onChange(async (value) => {
				settings.customAddress = value.trim();
				await save();
			});
	});

	new Setting(container)
		.setName('API key')
		.setDesc('Kept only on this device.')
		.addText((text) => {
			text.inputEl.type = 'password';
			text
				.setValue(getConnection(app, settings).key)
				.onChange((value) => saveKey(app, value));
		});

	showModelSetting(container, app, settings, save);

	for (const direction of ['older', 'newer'] as const) {
		new Setting(container)
			.setName(`Vim key for the ${direction} change`)
			.setDesc('Put a number before the last key to go further, such as \\2r.')
			.addText((text) =>
				text.setValue(settings.vimKeys[direction]).onChange(async (value) => {
					settings.vimKeys = {
						...settings.vimKeys,
						[direction]: value.trim(),
					};
					await save();
				}),
			);
	}

	const test = new Setting(container)
		.setName('Test connection')
		.setDesc('Sends one tiny request to the model.')
		.addButton((button) =>
			button.setButtonText('Test').onClick(async () => {
				button.setDisabled(true);
				test.setDesc('Testing...');
				test.setDesc(await testConnection(app, settings));
				button.setDisabled(false);
			}),
		);
}

function showModelSetting(
	container: HTMLElement,
	app: App,
	settings: Settings,
	save: () => Promise<void>,
): void {
	const setting = new Setting(container).setName('Model');
	setting.addDropdown((dropdown) => {
		const fill = (models: string[]) => {
			dropdown.selectEl.empty();
			for (const model of new Set([settings.model, ...models])) {
				dropdown.addOption(model, model);
			}
			dropdown.setValue(settings.model);
		};
		const load = async () => {
			const models = await loadModels(getConnection(app, settings));
			if (models.ok) fill(models.value);
			setting.setDesc(
				models.ok
					? `${models.value.length} models found.`
					: `Could not load the list: ${models.problem}.`,
			);
		};

		fill([]);
		dropdown.onChange(async (value) => {
			chooseModel(settings, value);
			await save();
		});
		setting.addExtraButton((button) =>
			button.setIcon('refresh-cw').setTooltip('Load the list again').onClick(load),
		);
		void load();
	});
}

async function testConnection(app: App, settings: Settings): Promise<string> {
	const started = Date.now();
	const answer = await askAi(
		getConnection(app, settings),
		crypto.randomUUID(),
		[{ role: 'user', content: 'Reply with OK.' }],
	);
	const seconds = ((Date.now() - started) / 1000).toFixed(1);
	return answer.ok
		? `Works. ${settings.model} answered in ${seconds} seconds.`
		: `Does not work: ${answer.problem}.`;
}
