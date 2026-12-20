interface Provider {
	name: string;
	address: string;
	models: string[];
}

export const PROVIDERS = {
	'opencode-go': {
		name: 'OpenCode Go',
		address: 'https://opencode.ai/inference/go/openai/v1',
		models: ['claude-haiku-5-5', 'gpt-6-luna', 'deepseek-v4.1-flash'],
	},
	openai: { name: 'OpenAI', address: 'https://api.openai.com/v1', models: [] },
	openrouter: {
		name: 'OpenRouter',
		address: 'https://openrouter.ai/api/v1',
		models: [],
	},
	gemini: {
		name: 'Google Gemini',
		address: 'https://generativelanguage.googleapis.com/v1beta/openai',
		models: [],
	},
	deepseek: {
		name: 'DeepSeek',
		address: 'https://api.deepseek.com/v1',
		models: [],
	},
	groq: { name: 'Groq', address: 'https://api.groq.com/openai/v1', models: [] },
	mistral: { name: 'Mistral', address: 'https://api.mistral.ai/v1', models: [] },
	xai: { name: 'xAI', address: 'https://api.x.ai/v1', models: [] },
	ollama: {
		name: 'Ollama (this computer)',
		address: 'http://localhost:11434/v1',
		models: [],
	},
	'lm-studio': {
		name: 'LM Studio (this computer)',
		address: 'http://localhost:1234/v1',
		models: [],
	},
	custom: { name: 'Custom', address: '', models: [] },
} satisfies Record<string, Provider>;

export type ProviderId = keyof typeof PROVIDERS;
