// The AI highlights graph (T096) on live `demo` media: the video service graph of the asset, drawn in the time slider
// while it is in use. Failures and the credentials come from a mocked `fetch`.
import { afterEach, describe, expect, it, type MockInstance, vi } from 'vitest';
import { normalizeOptions } from '../../../src/core/options/normalize.ts';
import { buildSource } from '../../../src/core/source/build-source.ts';
import { FEATURES } from '../../../src/player/features.ts';
import { DEMO, LIVE, LIVE_TEST, type MountedLayer, mountLayer, unmountLayers } from '../helpers/layer.ts';

afterEach(() => {
  unmountLayers();
  vi.restoreAllMocks();
});

const GRAPH = 'https://res.cloudinary.com/demo/video/upload/e_preview,fl_getinfo/sea_turtle?_s=vp';
const ANSWER = { units: 'seconds', measurements_per_unit: 1, data: [0, 1, 0.5] };

const graph = ({ root }: MountedLayer): HTMLElement | null => root.querySelector('.media-time-slider > .cld-highlights-graph');
const shape = (mounted: MountedLayer): string | null => graph(mounted)?.querySelector('svg > path')?.getAttribute('d') ?? null;

/** A layer with the controls and the graph, loading `publicId` with `sourceOptions`. */
function load(publicId: string, sourceOptions = {}, options = {}): MountedLayer {
  const mounted = mountLayer({ controls: true, aiHighlightsGraph: true, ...options });
  mounted.layer.source(publicId, { sourceTypes: ['mp4'], ...sourceOptions });
  return mounted;
}

/** Answers the graph requests with `answer`; others go to the network. */
function mockGraphs(answer: () => Response | Promise<Response>): MockInstance<typeof fetch> {
  const network = globalThis.fetch.bind(globalThis);
  return vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) =>
    (String(input).includes('fl_getinfo') ? answer() : network(input, init)));
}

describe('AI highlights graph', () => {
  it('draws the graph of the asset in the time slider, shown while the pointer is on it', LIVE_TEST, async () => {
    const files = vi.spyOn(globalThis, 'fetch');
    const mounted = load(DEMO.seaTurtle);
    await expect.poll(() => shape(mounted), LIVE).toMatch(/^M 0,[\d.]+ Q /);
    expect(files).toHaveBeenCalledWith(GRAPH, expect.not.objectContaining({ credentials: 'include' }));
    const element = graph(mounted) as HTMLElement;
    expect(element.getAttribute('aria-hidden')).toBe('true');
    // Behind the track and the preview, over the slider's full width
    expect(element.nextElementSibling?.matches('.media-time-slider-track')).toBe(true);
    const slider = element.parentElement as HTMLElement;
    expect(element.getBoundingClientRect().width).toBe(slider.getBoundingClientRect().width);
    expect(getComputedStyle(element).opacity).toBe('0');

    await expect.poll(() => mounted.media.readyState, LIVE).toBeGreaterThanOrEqual(HTMLMediaElement.HAVE_METADATA);
    const { left, top, width, height } = slider.getBoundingClientRect();
    slider.dispatchEvent(new PointerEvent('pointermove', { bubbles: true, clientX: left + width / 2, clientY: top + height / 2 }));
    await expect.poll(() => getComputedStyle(element).opacity, LIVE).toBe('0.8');
  });

  it('fetches the graph with the source credentials', LIVE_TEST, async () => {
    const files = mockGraphs(() => Response.json(ANSWER));
    const mounted = load(DEMO.seaTurtle, { withCredentials: true });
    await expect.poll(() => shape(mounted), LIVE).toBe('M 0,20 Q 0,20 150,10 Q 300,0 450,5 Q 600,10 600,10 L 600,20 L 0,20 Z');
    expect(files).toHaveBeenCalledWith(GRAPH, expect.objectContaining({ credentials: 'include' }));
  });

  it('[qa:VIDEO-21579/highlights-graph-follows-skin risk:low] fills the graph with the skin text colour at 30%, not a fixed colour (v4)', LIVE_TEST, async () => {
    for (const [colors, fill] of [[{ text: '#ff0000' }, 'color(srgb 1 0 0 / 0.3)'], [{ text: '#00ff00' }, 'color(srgb 0 1 0 / 0.3)']] as const) {
      mockGraphs(() => Response.json(ANSWER));
      const mounted = load(DEMO.seaTurtle, {}, { colors });
      await expect.poll(() => shape(mounted), LIVE).not.toBeNull();
      expect(getComputedStyle(graph(mounted)?.querySelector('svg') as SVGElement).fill).toBe(fill);
      vi.restoreAllMocks();
      unmountLayers();
    }
  });

  it('gives no graph, with a warning, when the answer does not load or has no values', LIVE_TEST, async () => {
    for (const response of [new Response('', { status: 404 }), Response.json({ data: [] })]) {
      mockGraphs(() => response);
      const warning = vi.spyOn(console, 'warn').mockImplementation(() => {});
      const mounted = load(DEMO.seaTurtle);
      await expect.poll(() => warning.mock.calls.flat().join(' '), LIVE).toContain('AI highlights graph could not be loaded');
      expect(graph(mounted)).toBeNull();
      vi.restoreAllMocks();
      unmountLayers();
    }
  });

  it('loads no chunk by default, or for a source without a graph (audio, raw URL)', () => {
    const graphFor = (publicId: string, sourceTypes: string[], options = {}): unknown => {
      const normalized = normalizeOptions([{ cloudName: DEMO.cloudName, ...options }]);
      return FEATURES.highlightsGraph?.(normalized, buildSource({ publicId, sourceTypes }, normalized));
    };
    expect(graphFor(DEMO.seaTurtle, ['mp4'])).toBeUndefined();
    expect(graphFor(DEMO.seaTurtle, ['audio'], { aiHighlightsGraph: true })).toBeUndefined();
    expect(graphFor('https://example.com/a.mp4', ['mp4'], { aiHighlightsGraph: true })).toBeUndefined();
  });

  it('stays with the chapter segments, which replace the track (FR-023)', LIVE_TEST, async () => {
    mockGraphs(() => Response.json(ANSWER));
    const mounted = load(DEMO.seaTurtle, { chapters: { 0: 'One', 5: 'Two' } });
    await expect.poll(() => shape(mounted), LIVE).not.toBeNull();
    await expect.poll(() => mounted.root.querySelector('.media-time-slider > .media-time-slider-chapters'), LIVE).not.toBeNull();
    expect(graph(mounted)).not.toBeNull();
  });

  it('removes the graph for the next source, also when the earlier answer comes after the change', LIVE_TEST, async () => {
    let answer: (response: Response) => void = () => {};
    const files = mockGraphs(() => new Promise((resolve) => (answer = resolve)));
    const mounted = load(DEMO.seaTurtle);
    await expect.poll(() => files.mock.calls.filter(([input]) => String(input).includes('fl_getinfo')).length, LIVE).toBe(1);
    const late = answer;

    mounted.layer.source(DEMO.dog, { sourceTypes: ['mp4'] });
    late(Response.json(ANSWER));
    await expect.poll(() => files.mock.calls.filter(([input]) => String(input).includes('fl_getinfo')).length, LIVE).toBe(2);
    answer(Response.json({ data: [1, 0] }));
    await expect.poll(() => shape(mounted), LIVE).toBe('M 0,0 Q 0,0 300,10 Q 600,20 600,20 L 600,20 L 0,20 Z');
    expect(mounted.root.querySelectorAll('.cld-highlights-graph')).toHaveLength(1);
  });
});
