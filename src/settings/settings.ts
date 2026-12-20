import { App } from 'obsidian';
import { Connection } from '../ai/client';
import { VimKeys } from '../editor/vim-keys';

export const OPENCODE_GO_ADDRESS = 'https://opencode.ai/inference/go/openai/v1';
const RECENT_MODELS = 4;
const KEY_ID = 'writer-assistant-api-key';

export interface Settings {
	provider: 'opencode-go' | 'custom';
	customAddress: string;
	model: string;
	recentModels: string[];
	isOn: boolean;
	vimKeys: VimKeys;
}

export const DEFAULT_SETTINGS: Settings = {
	provider: 'opencode-go',
	customAddress: '',
	model: 'claude-haiku-5-5',
	recentModels: ['claude-haiku-5-5', 'gpt-6-luna', 'deepseek-v4.1-flash'],
	isOn: true,
	vimKeys: { older: '\\r', newer: '\\R' },
};

export function getConnection(app: App, settings: Settings): Connection {
	return {
		address:
			settings.provider === 'opencode-go'
				? OPENCODE_GO_ADDRESS
				: settings.customAddress,
		key: app.secretStorage.getSecret(KEY_ID) ?? '',
		model: settings.model,
	};
}

export function saveKey(app: App, key: string): void {
	app.secretStorage.setSecret(KEY_ID, key.trim());
}

export function chooseModel(settings: Settings, model: string): void {
	settings.model = model;
	if (!settings.recentModels.includes(model)) {
		settings.recentModels = [model, ...settings.recentModels].slice(
			0,
			RECENT_MODELS,
		);
	}
}
