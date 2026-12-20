import { requestUrl } from 'obsidian';
import manifest from '../../manifest.json';
import {
	describeTokens,
	Message,
	problemOfStatus,
	readAnswer,
	readModels,
} from './chat';

const TIMEOUT_MS = 10_000;
export const NO_MODEL = 'no model chosen';

export interface Connection {
	address: string;
	key: string;
	model: string;
}

export type Result<T> = { ok: true; value: T } | { ok: false; problem: string };

export interface Answer {
	text: string;
	tokens: string;
}

export async function askAi(
	connection: Connection,
	sessionId: string,
	messages: Message[],
): Promise<Result<Answer>> {
	if (!connection.model) return { ok: false, problem: NO_MODEL };
	const response = await send(connection, '/chat/completions', {
		sessionId,
		body: { model: connection.model, messages },
	});
	if (!response.ok) return response;
	const answer = readAnswer(response.value);
	return answer === null
		? { ok: false, problem: 'unreadable answer' }
		: {
				ok: true,
				value: { text: answer, tokens: describeTokens(response.value) },
			};
}

export async function loadModels(
	connection: Connection,
): Promise<Result<string[]>> {
	const response = await send(connection, '/models');
	return response.ok
		? { ok: true, value: readModels(response.value) }
		: response;
}

async function send(
	{ address, key }: Connection,
	path: string,
	chat?: { sessionId: string; body: object },
): Promise<Result<unknown>> {
	const request = requestUrl({
		url: address.replace(/\/+$/, '') + path,
		method: chat ? 'POST' : 'GET',
		throw: false,
		headers: {
			'User-Agent': `${manifest.id}/${manifest.version}`,
			...(key && { Authorization: `Bearer ${key}` }),
			...(chat && {
				'Content-Type': 'application/json',
				...(isOpenCode(address) && { 'x-opencode-session': chat.sessionId }),
			}),
		},
		...(chat && { body: JSON.stringify(chat.body) }),
	}).then(
		(response): Result<unknown> => {
			const problem = problemOfStatus(response.status);
			return problem
				? { ok: false, problem }
				: { ok: true, value: parseJson(response.text) };
		},
		(): Result<unknown> => ({ ok: false, problem: 'no connection' }),
	);

	const timeout = new Promise<Result<unknown>>((resolve) => {
		window.setTimeout(
			() => resolve({ ok: false, problem: 'too slow' }),
			TIMEOUT_MS,
		);
	});
	return Promise.race([request, timeout]);
}

function isOpenCode(address: string): boolean {
	return address.startsWith('https://opencode.ai/');
}

function parseJson(text: string): unknown {
	try {
		return JSON.parse(text);
	} catch {
		return null;
	}
}
