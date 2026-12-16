// Captions, chapters, seek thumbnails and the AI highlights graph together (T097) on live `demo` media: each feature
// owns its track or element, so loading or removing captions keeps the others (FR-018), and the time slider shows the
// chapter segments, the graph and the preview thumbnail at once (FR-023). The caption file and the graph answer come
// from a mocked `fetch`; the sprite is the live one.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import type { VideojsPlayer } from '../../../src/player/context.ts';
import { DEMO, LIVE, LIVE_TEST, type MountedLayer, mountLayer, unmountLayers } from '../helpers/layer.ts';

afterEach(() => {
  unmountLayers();
  vi.restoreAllMocks();
});

const FILES = 'https://captions.example.com';
const VTT = 'WEBVTT\n\n00:00:01.000 --> 00:00:09.000\nHello sea turtle\n';
const GRAPH = { units: 'seconds', measurements_per_unit: 1, data: [0, 1, 0.5] };
const STARTS = { 0: 'Opening credits', 3: 'A dangerous quest', 8: 'The attack' };
const IMAGE = 'https://res.cloudinary.com/demo/video/upload/fl_sprite/sea_turtle.jpg';

type Store = VideojsPlayer['store'] & {
  readonly chaptersCues: ReadonlyArray<{ readonly text: string }>;
  readonly thumbnailsTrack: { readonly cues: readonly unknown[] } | null;
};

const store = (mounted: MountedLayer): Store => (mounted.layer.videojs as VideojsPlayer).store as Store;
/** The kinds and labels of the tracks the media has. */
const trackList = ({ media }: MountedLayer): string[] => [...media.textTracks].map(({ kind, label }) => `${kind}:${label}`).sort();
const chapters = (mounted: MountedLayer): string[] => store(mounted).chaptersCues.map(({ text }) => text);
const thumbnailCount = (mounted: MountedLayer): number => store(mounted).thumbnailsTrack?.cues.length ?? 0;
const graph = ({ root }: MountedLayer): Element | null => root.querySelector('.media-time-slider > .cld-highlights-graph svg > path');
const english = ({ media }: MountedLayer): string | undefined => [...media.textTracks].find(({ label }) => label === 'English')?.mode;

/** All four features on `sea_turtle`; the caption file and the graph answer are mocked. */
function loadAll(): MountedLayer {
  const network = globalThis.fetch.bind(globalThis);
  vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
    const url = String(input);
    if (url.startsWith(FILES)) return new Response(VTT);
    return url.includes('fl_getinfo') ? Response.json(GRAPH) : network(input, init);
  });
  const mounted = mountLayer({ controls: true, aiHighlightsGraph: true });
  mounted.layer.source(DEMO.seaTurtle, {
    sourceTypes: ['mp4'],
    chapters: STARTS,
    textTracks: { captions: { label: 'English', default: true, url: `${FILES}/en.vtt` } },
  });
  return mounted;
}

/** Waits until all four features show. */
async function allShown(mounted: MountedLayer): Promise<void> {
  await expect.poll(() => chapters(mounted), LIVE).toEqual(Object.values(STARTS));
  // The thumbnails load on the first use of the time slider
  await expect.poll(() => mounted.media.querySelector('track[label="thumbnails"]'), LIVE).not.toBeNull();
  mounted.root.querySelector('media-time-slider')?.dispatchEvent(new PointerEvent('pointerover', { bubbles: true }));
  await expect.poll(() => thumbnailCount(mounted), LIVE).toBeGreaterThan(0);
  await expect.poll(() => graph(mounted), LIVE).not.toBeNull();
  // The default track loads with the source (v4)
  await expect.poll(() => english(mounted), LIVE).toBe('hidden');
}

describe('text tracks together', () => {
  it('keeps the chapters, the thumbnails and the graph when captions turn off and on (FR-018)', LIVE_TEST, async () => {
    const mounted = loadAll();
    await allShown(mounted);
    const segments = mounted.root.querySelector('.media-time-slider-chapters');
    const others = [...mounted.media.querySelectorAll('track:is([kind="chapters"], [label="thumbnails"])')];
    expect(others).toHaveLength(2);

    // The Compat skin shows the control bar once playback starts
    await mounted.media.play();
    mounted.media.pause();
    await expect.poll(() => mounted.media.readyState, LIVE).toBeGreaterThanOrEqual(HTMLMediaElement.HAVE_METADATA);
    mounted.media.currentTime = 1;
    const captions = mounted.root.querySelector('.media-captions-button') as HTMLElement;
    await expect.poll(() => getComputedStyle(captions).visibility, LIVE).toBe('visible');
    captions.focus();
    await userEvent.keyboard('c');
    await expect.poll(() => english(mounted), LIVE).toBe('disabled');
    expect(chapters(mounted)).toEqual(Object.values(STARTS));
    expect(thumbnailCount(mounted)).toBeGreaterThan(0);
    await userEvent.keyboard('c');
    await expect.poll(() => english(mounted), LIVE).toBe('hidden');

    expect(trackList(mounted)).toEqual(['captions:English', 'chapters:', 'metadata:thumbnails']);
    expect(others.every((track) => track.isConnected)).toBe(true);
    expect(chapters(mounted)).toEqual(Object.values(STARTS));
    expect(thumbnailCount(mounted)).toBeGreaterThan(0);
    expect(mounted.root.querySelector('.media-time-slider-chapters')).toBe(segments);
    expect(graph(mounted)).not.toBeNull();
  });

  it('removes only the captions for a source without them, and the next source brings its own tracks', LIVE_TEST, async () => {
    const mounted = loadAll();
    await allShown(mounted);

    mounted.layer.source(DEMO.seaTurtle, { sourceTypes: ['mp4'], chapters: STARTS });
    await expect.poll(() => trackList(mounted), LIVE).toEqual(['chapters:', 'metadata:thumbnails']);
    await expect.poll(() => chapters(mounted), LIVE).toEqual(Object.values(STARTS));
    await expect.poll(() => thumbnailCount(mounted), LIVE).toBeGreaterThan(0);
    await expect.poll(() => graph(mounted), LIVE).not.toBeNull();
    expect(mounted.root.querySelector('.media-captions-button')).toBeNull();
    // One of each: the earlier source's elements are gone
    expect(mounted.root.querySelectorAll('.cld-highlights-graph, .media-time-slider-chapters')).toHaveLength(2);
  });

  it('shows the chapter segments, the graph and the preview thumbnail and chapter title in one time slider (FR-023)', LIVE_TEST, async () => {
    const mounted = loadAll();
    await allShown(mounted);
    await expect.poll(() => mounted.media.readyState, LIVE).toBeGreaterThanOrEqual(HTMLMediaElement.HAVE_METADATA);
    const slider = mounted.root.querySelector('.media-time-slider') as HTMLElement;
    expect(slider.querySelectorAll(':scope > .media-time-slider-chapters > .media-time-slider-chapter').length).toBeGreaterThanOrEqual(3);

    // Half of the media, in "A dangerous quest" (3–8 s)
    const { left, top, width, height } = slider.getBoundingClientRect();
    slider.dispatchEvent(new PointerEvent('pointermove', { bubbles: true, clientX: left + width / 2, clientY: top + height / 2 }));
    const image = slider.querySelector('.media-slider-thumbnail-image') as HTMLImageElement;
    await expect.poll(() => image.getAttribute('src'), LIVE).toBe(IMAGE);
    await expect.poll(() => slider.querySelector('media-time-slider-chapter-title')?.textContent?.trim(), LIVE).toBe('A dangerous quest');
    await expect.poll(() => getComputedStyle(slider.querySelector('.cld-highlights-graph') as Element).opacity, LIVE).toBe('0.8');
  });
});
