export interface NumberedKeys {
	keys: string;
	steps: number;
}

export function keysWithNumber(keys: string): NumberedKeys[] {
	const [, leader, lastKey] = /^(.+?)(<[^>]+>|.)$/.exec(keys) ?? [];
	if (!leader || !lastKey) return [];
	return [1, 2, 3, 4, 5, 6, 7, 8, 9].map((steps) => ({
		keys: `${leader}${steps}${lastKey}`,
		steps,
	}));
}
