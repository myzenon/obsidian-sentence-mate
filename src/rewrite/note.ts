export interface Line {
	from: number;
	text: string;
}

export function splitLines(note: string): Line[] {
	let from = 0;
	return note.split('\n').map((text) => {
		const line = { from, text };
		from += text.length + 1;
		return line;
	});
}

const AI_OFF_LINE = /^[ \t]*%%[ \t]*ai-off[ \t]*%%[ \t]*$/m;

export function isAiOff(note: string): boolean {
	return AI_OFF_LINE.test(note);
}

export interface TextChange {
	from: number;
	to: number;
	insert: string;
}

export function toggleAiOff(note: string): TextChange {
	const offLine = AI_OFF_LINE.exec(note);
	if (offLine) {
		const end = offLine.index + offLine[0].length;
		return { from: offLine.index, to: Math.min(end + 1, note.length), insert: '' };
	}
	const lines = splitLines(note);
	const firstLine = lines[findPropertiesEnd(lines) + 1];
	return firstLine
		? { from: firstLine.from, to: firstLine.from, insert: '%% ai-off %%\n' }
		: { from: note.length, to: note.length, insert: '\n%% ai-off %%\n' };
}

const LINE_PREFIX =
	/^\s*(?:>\s*)*(?:\[![\w-]+\][+-]?\s*)?(?:#{1,6}\s+|(?:[-*+]|\d+[.)])\s+(?:\[.\]\s+)?)?/;

export function linePrefix(line: string): string {
	return LINE_PREFIX.exec(line)?.[0] ?? '';
}

const BLOCK_MARKERS = [/^(`{3,}|~{3,})/, /^(\$\$)/, /^(%%)/];
const INDENTED_CODE = /^(?: {4}|\t)(?!\s*(?:[-*+]|\d+[.)])\s)/;
const TABLE_ROW = /^\s*(?:>\s*)*\|/;
const HTML_LINE = /^\s*<\/?[a-z!]/i;

export function proseLines(lines: Line[]): boolean[] {
	const propertiesEnd = findPropertiesEnd(lines);
	let openBlock: string | null = null;

	return lines.map(({ text }, index) => {
		if (index <= propertiesEnd) return false;
		const content = text.replace(/^\s*(?:>\s*)*(?:[-*+]\s+)?/, '');

		if (openBlock !== null) {
			if (content.trimEnd().endsWith(openBlock)) openBlock = null;
			return false;
		}
		const marker = blockMarker(content);
		if (marker) {
			const closesOnSameLine = content.slice(marker.length).includes(marker);
			if (!closesOnSameLine) openBlock = marker;
			return false;
		}
		return ![INDENTED_CODE, TABLE_ROW, HTML_LINE].some((skipped) =>
			skipped.test(text),
		);
	});
}

function findPropertiesEnd(lines: Line[]): number {
	if (lines[0]?.text.trimEnd() !== '---') return -1;
	return lines.findIndex(
		({ text }, index) => index > 0 && text.trimEnd() === '---',
	);
}

function blockMarker(content: string): string | undefined {
	for (const pattern of BLOCK_MARKERS) {
		const marker = pattern.exec(content)?.[1];
		if (marker) return marker;
	}
	return undefined;
}
