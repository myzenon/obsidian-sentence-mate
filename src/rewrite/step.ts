export const NOT_VISITED = -1;

export function countBack(count: number, steps: number): number {
	return Math.max(0, count - steps);
}

export function stepOlder(count: number, visited: number): number {
	return countBack(visited === NOT_VISITED ? count : visited, 1);
}

export function stepNewer(count: number, steps: number, visited: number): number {
	const start = visited === NOT_VISITED ? count : visited;
	return Math.min(count - 1, start + steps);
}
