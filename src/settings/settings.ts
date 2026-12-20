import { App } from 'obsidian';
import { Connection } from '../ai/client';
import { ProviderId, PROVIDERS } from '../ai/providers';
import { VimKeys } from '../editor/vim-keys';

const RECENT_MODELS = 4;
const KEY_ID = 'writer-assistant-api-key';

export interface Settings {
	provider: ProviderId;
	customAddress: string;
	model: string;
	recentModels: string[];
	isOn: boolean;
	vimKeys: VimKeys;
}

export const DEFAULT_SETTINGS: Settings = {
	provider: 'opencode-go',
	customAddress: '',
	model: PROVIDERS['opencode-go'].models[0] ?? '',
	recentModels: PROVIDERS['opencode-go'].models,
	isOn: true,
	vimKeys: { older: '\\r', newer: '\\R' },
};

export function getConnection(app: App, settings: Settings): Connection {
	return {
		address:
			settings.provider === 'custom'
				? settings.customAddress
				: PROVIDERS[settings.provider].address,
		key: app.secretStorage.getSecret(keyId(settings.provider)) ?? '',
		model: settings.model,
	};
}

export function saveKey(app: App, settings: Settings, key: string): void {
	app.secretStorage.setSecret(keyId(settings.provider), key.trim());
}

function keyId(provider: ProviderId): string {
	return provider === 'opencode-go' ? KEY_ID : `${KEY_ID}-${provider}`;
}

export function chooseProvider(settings: Settings, provider: ProviderId): void {
	const models: string[] = PROVIDERS[provider].models;
	settings.provider = provider;
	settings.model = models[0] ?? '';
	settings.recentModels = models;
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
