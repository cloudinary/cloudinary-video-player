// Chapters (T094, FR-023) on live `demo` media: the `chapters` of a source as a `<track kind="chapters">` that
// Video.js reads (segments of the time slider, the title in its preview), the v4 current chapter in the control bar,
// and the `chaptersButton` menu. `snow_horses` has chapters in the video service; other files come from a mocked
// `fetch`.
import { afterEach, describe, expect, it, type MockInstance, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import type { VideojsPlayer } from '../../../src/player/context.ts';
import { DEMO, LIVE, LIVE_TEST, type MountedLayer, mountLayer, unmountLayers } from '../helpers/layer.ts';

afterEach(() => {
  unmountLayers();
  vi.restoreAllMocks();
});

const SNOW_HORSES = 'snow_horses';
// The `snow_horses` chapters of the video service, in the object form
const STARTS = { 0: 'Opening credits', 3: 'A dangerous quest', 8: 'The attack' };
const TITLES = Object.values(STARTS);
const FILES = 'https://chapters.example.com';
const VTT = 'WEBVTT\n\n00:00:00.000 --> 00:00:04.000\nFirst\n\n00:00:04.000 --> 00:00:09.000\nSecond\n';

type Store = VideojsPlayer['store'] & { readonly chaptersCues: ReadonlyArray<{ readonly endTime: number; readonly text: string }> };

const store = (mounted: MountedLayer): Store => (mounted.layer.videojs as VideojsPlayer).store as Store;
const chapterTitles = (mounted: MountedLayer): string[] => store(mounted).chaptersCues.map(({ text }) => text);
const chaptersTracks = ({ media }: MountedLayer): HTMLTrackElement[] => [...media.querySelectorAll<HTMLTrackElement>('track[kind="chapters"]')];
const current = ({ root }: MountedLayer): string | null => root.querySelector('.media-chapter-display')?.textContent ?? null;
const button = ({ root }: MountedLayer): HTMLElement | null => root.querySelector('.media-chapters-button');
const buttonShown = (mounted: MountedLayer): boolean => getComputedStyle(button(mounted) as Element).display !== 'none';
const items = ({ root }: MountedLayer): Element[] => [...root.querySelectorAll('.media-chapters-popup media-menu-radio-item')];
const checked = (mounted: MountedLayer): string | undefined =>
  items(mounted).find((item) => item.getAttribute('aria-checked') === 'true')?.textContent?.trim();

/** A layer with the controls, loading `publicId` as `sourceType` with `sourceOptions`. */
function load(publicId: string, sourceOptions = {}, options = {}, sourceType = 'mp4'): MountedLayer {
  const mounted = mountLayer({ controls: true, ...options });
  mounted.layer.source(publicId, { sourceTypes: [sourceType], ...sourceOptions });
  return mounted;
}

/** Seeks once the media has metadata. */
async function seek({ media }: MountedLayer, time: number): Promise<void> {
  await expect.poll(() => media.readyState, LIVE).toBeGreaterThanOrEqual(HTMLMediaElement.HAVE_METADATA);
  media.currentTime = time;
}

/** Answers the requests under `FILES` and of the chapters service with `answer`; others go to the network. */
function mockFiles(answer: () => Response | Promise<Response>): MockInstance<typeof fetch> {
  const network = globalThis.fetch.bind(globalThis);
  return vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
    const url = String(input);
    return url.startsWith(FILES) || url.includes('/chapters/') ? answer() : network(input, init);
  });
}

describe('chapters', () => {
  it('shows the video-service chapters as segments, with the title in the preview and the control bar', LIVE_TEST, async () => {
    const mounted = load(SNOW_HORSES, { chapters: true });
    await expect.poll(() => chapterTitles(mounted), LIVE).toEqual(TITLES);

    // One Blob `<track>`, `hidden`: Video.js reads it, and the browser draws nothing
    const [track] = chaptersTracks(mounted);
    expect(track?.src).toMatch(/^blob:/);
    expect(track?.track.mode).toBe('hidden');
    // The Compat segments, one per range of the store (the service file has gaps between chapters)
    const { root } = mounted;
    expect(root.querySelector('.media-time-slider > .media-time-slider-track')).toBeNull();
    await expect.poll(() => root.querySelectorAll('.media-time-slider-chapters > .media-time-slider-chapter').length, LIVE)
      .toBeGreaterThanOrEqual(TITLES.length);
    expect(root.querySelector('.media-time-slider-value + media-time-slider-chapter-title')).not.toBeNull();

    await seek(mounted, 4);
    await expect.poll(() => current(mounted), LIVE).toBe('A dangerous quest');
    // Without `chaptersButton`, no menu
    expect(button(mounted)).toBeNull();
  });

  it('makes the object form end at the next start, and the last one with the media', LIVE_TEST, async () => {
    const mounted = load(DEMO.seaTurtle, { chapters: STARTS });
    await expect.poll(() => chapterTitles(mounted), LIVE).toEqual(TITLES);
    await expect.poll(() => Number.isFinite(mounted.media.duration), LIVE).toBe(true);
    await expect.poll(() => store(mounted).chaptersCues.at(-1)?.endTime, LIVE).toBe(mounted.media.duration);
    expect(store(mounted).chaptersCues[0]?.endTime).toBe(3);

    await seek(mounted, 9);
    await expect.poll(() => current(mounted), LIVE).toBe('The attack');
  });

  it('lists the chapters in the `chaptersButton` menu, which seeks to the start of one', LIVE_TEST, async () => {
    const mounted = load(DEMO.seaTurtle, { chapters: STARTS }, { chaptersButton: true });
    await expect.poll(() => items(mounted).map((item) => item.textContent?.trim()), LIVE).toEqual(TITLES);
    expect(buttonShown(mounted)).toBe(true);
    await expect.poll(() => checked(mounted), LIVE).toBe('Opening credits');

    (items(mounted)[2] as HTMLElement).click();
    await expect.poll(() => mounted.media.currentTime, LIVE).toBe(8);
    await expect.poll(() => checked(mounted), LIVE).toBe('The attack');

    // The current chapter again: back to its start
    await seek(mounted, 9);
    (items(mounted)[2] as HTMLElement).click();
    await expect.poll(() => mounted.media.currentTime, LIVE).toBe(8);
  });

  it('opens the menu and picks a chapter with the keyboard', LIVE_TEST, async () => {
    const mounted = load(DEMO.seaTurtle, { chapters: STARTS }, { chaptersButton: true });
    await expect.poll(() => items(mounted).length, LIVE).toBe(TITLES.length);
    // The Compat skin shows the control bar once playback starts; paused at 0, it counts as not started
    await mounted.media.play();
    mounted.media.pause();
    await seek(mounted, 1);
    const chapters = button(mounted) as HTMLElement;
    await expect.poll(() => getComputedStyle(chapters).visibility, LIVE).toBe('visible');
    await expect.poll(() => chapters.getAttribute('aria-haspopup'), LIVE).toBe('menu');
    chapters.focus();
    await userEvent.keyboard('{Enter}'); // opens, on the current chapter
    const focused = (): string | null | undefined => document.activeElement?.getAttribute('value');
    await expect.poll(focused, LIVE).toBe('0');
    await userEvent.keyboard('{ArrowDown}');
    await expect.poll(focused, LIVE).toBe('1');
    await userEvent.keyboard('{Enter}');
    await expect.poll(() => mounted.media.currentTime, LIVE).toBe(3);
    await expect.poll(() => document.activeElement, LIVE).toBe(chapters);
  });

  it('cuts a long title in the control bar, and keeps the menu inside a narrow player', LIVE_TEST, async () => {
    const long = 'A very long chapter title that goes on and on, much longer than the control bar of a small player';
    const mounted = load(DEMO.seaTurtle, { chapters: { 0: long, 5: 'Short' } }, { chaptersButton: true });
    const { root } = mounted;
    // Over 22.5rem, so the current chapter shows
    root.style.width = '400px';
    await expect.poll(() => current(mounted), LIVE).toBe(long);
    await mounted.media.play();
    mounted.media.pause();
    await seek(mounted, 1);
    const chapters = button(mounted) as HTMLElement;
    await expect.poll(() => getComputedStyle(chapters).visibility, LIVE).toBe('visible');

    const row = root.querySelector('.video-controls-row') as HTMLElement;
    const display = root.querySelector('.media-chapter-display') as HTMLElement;
    expect(row.scrollWidth).toBeLessThanOrEqual(row.clientWidth);
    // Cut, but still shown in the free space of the bar
    expect(display.scrollWidth).toBeGreaterThan(display.clientWidth);
    expect(display.clientWidth).toBeGreaterThan(40);
    expect(display.getBoundingClientRect().right).toBeLessThanOrEqual(chapters.getBoundingClientRect().left);

    chapters.click();
    const popup = root.querySelector('.media-chapters-popup') as HTMLElement;
    await expect.poll(() => popup.matches(':popover-open'), LIVE).toBe(true);
    const box = root.getBoundingClientRect();
    const menu = popup.getBoundingClientRect();
    expect(menu.left).toBeGreaterThanOrEqual(box.left);
    expect(menu.right).toBeLessThanOrEqual(box.right);
  });

  it('loads without the control bar, which can show later', LIVE_TEST, async () => {
    const mounted = load(DEMO.seaTurtle, { chapters: STARTS }, { controls: false, chaptersButton: true });
    await expect.poll(() => chapterTitles(mounted), LIVE).toEqual(TITLES);
    expect(items(mounted)).toHaveLength(TITLES.length);
  });

  it('places the button after the speed button and before the captions button, in any load order', LIVE_TEST, async () => {
    const mounted = load(DEMO.seaTurtle, { chapters: STARTS, textTracks: { captions: { label: 'English', url: `${FILES}/en.vtt` } } }, {
      chaptersButton: true,
      playbackRates: [1, 2],
    });
    const order = (): string[] =>
      [...mounted.root.querySelectorAll('.video-controls-row > .video-controls-group:last-child > :is(media-playback-rate-button, button)')]
        .map((element) => element.classList[1] ?? '');
    await expect.poll(order, LIVE).toEqual(['media-playback-rate-button', 'media-chapters-button', 'media-captions-button']);
  });

  it('fetches a chapters file with the source credentials', LIVE_TEST, async () => {
    const files = mockFiles(() => new Response(VTT));
    const mounted = load(DEMO.seaTurtle, { chapters: { url: `${FILES}/chapters.vtt` }, withCredentials: true });
    await expect.poll(() => chapterTitles(mounted), LIVE).toEqual(['First', 'Second']);
    expect(files).toHaveBeenCalledWith(`${FILES}/chapters.vtt`, expect.objectContaining({ credentials: 'include' }));
  });

  it('gives no chapters, with a warning, while the video service still makes them (202)', LIVE_TEST, async () => {
    mockFiles(() => new Response('', { status: 202 }));
    const warning = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const mounted = load(DEMO.seaTurtle, { chapters: true }, { chaptersButton: true });
    await expect.poll(() => warning.mock.calls.flat().join(' '), LIVE).toContain('Chapters could not be loaded');
    expect(chaptersTracks(mounted)).toEqual([]);
    expect(chapterTitles(mounted)).toEqual([]);
    expect(buttonShown(mounted)).toBe(false);
    expect(current(mounted)).toBe('');
  });

  it('reads the chapters of an HLS source through the engine element', LIVE_TEST, async () => {
    const mounted = load(DEMO.seaTurtle, { chapters: STARTS }, {}, 'hls');
    await expect.poll(() => mounted.engine(), LIVE).toBe('hlsjs-video');
    await expect.poll(() => chapterTitles(mounted), LIVE).toEqual(TITLES);
  });

  it('removes all of it for the next source, also a file that loads after the change', LIVE_TEST, async () => {
    let answer: (response: Response) => void = () => {};
    mockFiles(() => new Promise((resolve) => (answer = resolve)));
    const mounted = load(SNOW_HORSES, { chapters: { url: `${FILES}/late.vtt` } }, { chaptersButton: true });
    const { root } = mounted;
    await expect.poll(() => root.querySelector('media-time-slider-chapters'), LIVE).not.toBeNull();
    expect(button(mounted)).not.toBeNull();

    mounted.layer.source(DEMO.seaTurtle, { sourceTypes: ['mp4'] });
    answer(new Response(VTT));
    await expect.poll(() => root.querySelector('.media-time-slider > .media-time-slider-track'), LIVE).not.toBeNull();
    expect(root.querySelector('media-time-slider-chapters, media-time-slider-chapter-title, .media-chapter-display')).toBeNull();
    expect(button(mounted)).toBeNull();
    await expect.poll(() => mounted.media.readyState, LIVE).toBeGreaterThanOrEqual(HTMLMediaElement.HAVE_METADATA);
    expect(chaptersTracks(mounted)).toEqual([]);
    expect(chapterTitles(mounted)).toEqual([]);
  });
});
