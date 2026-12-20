import { Range } from './range';

const FILE_EXTENSIONS =
	'tsx?|jsx?|mjs|cjs|json|mdx?|py|go|rs|java|kt|rb|php|cs|cpp|css|scss|html|xml|ya?ml|toml|ini|env|sh|sql|txt|csv|lock|log';

const PROTECTED = new RegExp(
	[
		'`+[^`]+`+',
		'`[^`]*$',
		'!?\\[\\[[^\\]]*\\]\\]',
		'!?\\[\\[[^\\]]*$',
		'!?\\[[^\\]]*\\]\\([^)]*\\)',
		'\\$[^$\\s][^$]*\\$',
		'%%.*?%%',
		'<[^>\\s][^>]*>',
		'[a-z][a-z0-9+.-]*://[^\\s)]+',
		'[^\\s,;]*[/\\\\][^\\s,;]*[^\\s,;.!?:]',
		'[\\w$]+(?:\\.[\\w$]+)*\\([^)\\s]*\\)',
		`[\\w.-]*\\.(?:${FILE_EXTENSIONS})\\b`,
		'\\w+_\\w+',
		'\\b[a-z]+[A-Z]\\w*',
		'(?<=^|\\s)--?[a-zA-Z][\\w-]*',
		'(?<=^|\\s)#[^\\s#]+',
		'\\|',
	].join('|'),
	'g',
);

export function protectedRanges(text: string): Range[] {
	return [...text.matchAll(PROTECTED)].map((match) => ({
		from: match.index,
		to: match.index + match[0].length,
	}));
}

export function protectedPieces(text: string): string[] {
	return protectedRanges(text)
		.map(({ from, to }) => text.slice(from, to))
		.sort();
}
