/**
 * The AI highlights graph (`aiHighlightsGraph`): the `data` of the video service answer, one value from 0 to 1 per
 * second, drawn as v4 did: a smooth line over the values, filled down to the bottom.
 */

/** The `data` of a highlights answer: at least two finite numbers, else `null`. */
export function highlightsData(answer: unknown): number[] | null {
  const data = (answer as { data?: unknown } | null)?.data;
  return Array.isArray(data) && data.length > 1 && data.every((value) => typeof value === 'number' && Number.isFinite(value)) ? data : null;
}

/** The SVG path of the graph in a `width` × `height` box: quadratic curves through the midpoints, as v4. */
export function highlightsPath(data: readonly number[], width: number, height: number): string {
  const step = width / (data.length - 1);
  const points = data.map((value, index) => [index * step, height - value * height] as const);
  const [firstX, firstY] = points[0] as readonly [number, number];
  const [lastX, lastY] = points.at(-1) as readonly [number, number];
  const curves = points.slice(0, -1).map(([x, y], index) => {
    const [nextX, nextY] = points[index + 1] as readonly [number, number];
    return `Q ${x},${y} ${(x + nextX) / 2},${(y + nextY) / 2}`;
  });
  return [`M ${firstX},${firstY}`, ...curves, `Q ${lastX},${lastY} ${lastX},${lastY}`, `L ${lastX},${height} L ${firstX},${height} Z`].join(' ');
}
