import { App, PluginSettingTab, Setting } from 'obsidian';
import { rewriteMessages } from '../ai/chat';
import { askAi, loadModels } from '../ai/client';
import { ProviderId, PROVIDERS } from '../ai/providers';
import type WriterAssistantPlugin from '../main';
import {
	chooseModel,
	chooseProvider,
	getConnection,
	saveKey,
	Settings,
} from './settings';

const TEST_SENTENCE =
	'the system needs to support multiple user usage, e.g like 1000 users in the same time.';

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
		.addDropdown((dropdown) => {
			for (const [id, { name }] of Object.entries(PROVIDERS)) {
				dropdown.addOption(id, name);
			}
			dropdown.setValue(settings.provider).onChange(async (value) => {
				chooseProvider(settings, value as ProviderId);
				await save();
				redraw();
			});
		});

	new Setting(container).setName('Address').addText((text) => {
		const isCustom = settings.provider === 'custom';
		text
			.setPlaceholder('http://localhost:11434/v1')
			.setValue(getConnection(app, settings).address)
			.setDisabled(!isCustom)
			.onChange(async (value) => {
				settings.customAddress = value.trim();
				await save();
			});
	});

	new Setting(container)
		.setName('API key')
		.setDesc('Kept only on this device, one for each provider.')
		.addText((text) => {
			text.inputEl.type = 'password';
			text
				.setValue(getConnection(app, settings).key)
				.onChange((value) => saveKey(app, settings, value));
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
		.setDesc('Sends one sentence to the model and shows the time and tokens.')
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
				dropdown.addOption(model, model || 'Choose a model');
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
		rewriteMessages(TEST_SENTENCE, { before: '', after: '' }),
	);
	const seconds = ((Date.now() - started) / 1000).toFixed(1);
	return answer.ok
		? `Works. ${settings.model} answered in ${seconds} seconds: "${answer.value.text}" ${answer.value.tokens}`
		: `Does not work: ${answer.problem}.`;
}
