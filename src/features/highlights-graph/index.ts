// The AI highlights graph (T096, `aiHighlightsGraph`, as v4): the video service measures how engaging each second is,
// and the time slider shows it as a filled curve while the pointer is on it. Fetched with the source's credentials.
// Decorative (the slider and its preview carry the time), so hidden from assistive technology. A failed answer gives
// no graph; the video still plays.
import { warn } from '../../core/log.js';
import { highlightsData, highlightsPath } from '../../core/highlights-graph.js';
import { highlightsGraphUrl } from '../../core/source/build-source.js';
import type { FeatureContext, Teardown } from '../../player/context.js';

const SVG = 'http://www.w3.org/2000/svg';
// The v4 drawing box, stretched to the slider
const WIDTH = 600;
const HEIGHT = 20;

/** The graph values, or `null` when the answer does not load or has none (an HTTP error, the network, or `signal`). */
async function graphData(url: string, withCredentials: boolean, signal: AbortSignal): Promise<number[] | null> {
  try {
    const response = await fetch(url, { signal, ...(withCredentials && { credentials: 'include' }) });
    return response.ok ? highlightsData(await response.json()) : null;
  } catch {
    // Network error, abort, or not JSON
    return null;
  }
}

export function setup({ player, source, signal }: FeatureContext): Teardown {
  const graph = Object.assign(document.createElement('div'), { className: 'cld-highlights-graph' });
  graph.setAttribute('aria-hidden', 'true');

  void graphData(highlightsGraphUrl(source) as string, source.withCredentials, signal).then((data) => {
    if (signal.aborted) return;
    if (!data) {
      warn('AI highlights graph could not be loaded');
      return;
    }
    const svg = document.createElementNS(SVG, 'svg');
    svg.setAttribute('viewBox', `0 0 ${WIDTH} ${HEIGHT}`);
    svg.setAttribute('preserveAspectRatio', 'none');
    const path = document.createElementNS(SVG, 'path');
    path.setAttribute('d', highlightsPath(data, WIDTH, HEIGHT));
    svg.append(path);
    graph.append(svg);
    // First in the slider, so the track and the preview draw over it
    player.querySelector('.media-time-slider')?.prepend(graph);
  });

  return () => graph.remove();
}
