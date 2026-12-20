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
		return !isTableRow(text) && !INDENTED_CODE.test(text) && !HTML_LINE.test(text);
	});
}

export function isTableRow(line: string): boolean {
	return TABLE_ROW.test(line);
}

export function findPropertiesEnd(lines: Line[]): number {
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
