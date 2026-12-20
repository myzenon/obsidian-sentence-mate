export interface WordChange {
	from: number;
	to: number;
	before: string;
	after: string;
}

const TOKEN = /[\p{L}\p{N}'’_-]+|\s+|[^\p{L}\p{N}'’_\s-]/gu;

interface Token {
	before: string;
	after: string;
}

export function wordChanges(original: string, rewritten: string): WordChange[] {
	const steps = compareTokens(
		original.match(TOKEN) ?? [],
		rewritten.match(TOKEN) ?? [],
	);
	return locate(showDeletions(joinAcrossSpaces(joinNeighbours(steps))));
}

function isChanged({ before, after }: Token): boolean {
	return before !== after;
}

function compareTokens(a: string[], b: string[]): Token[] {
	const common = Array.from({ length: a.length + 1 }, () =>
		new Array<number>(b.length + 1).fill(0),
	);
	const at = (i: number, j: number) => common[i]?.[j] ?? 0;
	for (let i = a.length - 1; i >= 0; i--) {
		for (let j = b.length - 1; j >= 0; j--) {
			common[i]![j] =
				a[i] === b[j]
					? at(i + 1, j + 1) + 1
					: Math.max(at(i + 1, j), at(i, j + 1));
		}
	}

	const steps: Token[] = [];
	let i = 0;
	let j = 0;
	while (i < a.length || j < b.length) {
		if (i < a.length && j < b.length && a[i] === b[j]) {
			steps.push({ before: a[i++]!, after: b[j++]! });
		} else if (j >= b.length || (i < a.length && at(i + 1, j) >= at(i, j + 1))) {
			steps.push({ before: a[i++]!, after: '' });
		} else {
			steps.push({ before: '', after: b[j++]! });
		}
	}
	return steps;
}

function join(a: Token, b: Token): Token {
	return { before: a.before + b.before, after: a.after + b.after };
}

function joinNeighbours(tokens: Token[]): Token[] {
	const joined: Token[] = [];
	for (const token of tokens) {
		const last = joined[joined.length - 1];
		if (last && isChanged(last) && isChanged(token)) {
			joined[joined.length - 1] = join(last, token);
		} else {
			joined.push(token);
		}
	}
	return joined;
}

function joinAcrossSpaces(tokens: Token[]): Token[] {
	const joined: Token[] = [];
	for (const token of tokens) {
		const space = joined[joined.length - 1];
		const change = joined[joined.length - 2];
		const isSpaceBetweenChanges =
			space && change && isChanged(token) && isChanged(change) &&
			!isChanged(space) && space.before.trim() === '';
		if (isSpaceBetweenChanges) {
			joined.splice(-2, 2, join(join(change, space), token));
		} else {
			joined.push(token);
		}
	}
	return joined;
}

function showDeletions(tokens: Token[]): Token[] {
	const shown: Token[] = [];
	for (let index = 0; index < tokens.length; index++) {
		const token = tokens[index]!;
		if (!isChanged(token) || token.after.trim() !== '') {
			shown.push(token);
			continue;
		}
		let widened = token;
		while (widened.after.trim() === '' && shown.length > 0) {
			widened = join(shown.pop()!, widened);
		}
		while (widened.after.trim() === '' && index + 1 < tokens.length) {
			widened = join(widened, tokens[++index]!);
		}
		shown.push(widened);
	}
	return shown;
}

function locate(tokens: Token[]): WordChange[] {
	const changes: WordChange[] = [];
	let from = 0;
	for (const token of tokens) {
		const to = from + token.before.length;
		if (isChanged(token)) changes.push({ from, to, ...token });
		from = to;
	}
	return changes;
}
