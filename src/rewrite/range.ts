export interface Range {
	from: number;
	to: number;
}

export function mergeRanges(ranges: Range[]): Range[] {
	const merged: Range[] = [];
	for (const range of [...ranges].sort((a, b) => a.from - b.from)) {
		const last = merged[merged.length - 1];
		if (last && range.from <= last.to) {
			merged[merged.length - 1] = {
				from: last.from,
				to: Math.max(last.to, range.to),
			};
		} else {
			merged.push(range);
		}
	}
	return merged;
}

export function removeRange(ranges: Range[], removed: Range): Range[] {
	return ranges.flatMap(({ from, to }) => {
		if (to <= removed.from || from >= removed.to) return [{ from, to }];
		return [
			{ from, to: removed.from },
			{ from: removed.to, to },
		].filter((rest) => rest.to > rest.from);
	});
}
