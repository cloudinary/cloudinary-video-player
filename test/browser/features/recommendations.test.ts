// The recommendations end screen (T102, FR-021) on live `demo` media: at the end with `autoShowRecommendations`, up to
// four items in a named dialog, the first one large; a click loads and plays; a replay, `Escape` and the next source
// take it away; a list from a function, also async; nothing for an empty or a stale list; and the playlist rule.
import { afterEach, describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import type { SourceOptions } from '../../../src/core/options/types.ts';
import { PlaylistController } from '../../../src/shell/playlist.ts';
import { DEMO, LIVE, LIVE_TEST, type MountedLayer, mountLayer, nameOf, unmountLayers } from '../helpers/layer.ts';

afterEach(unmountLayers);

const ITEMS: SourceOptions[] = [
  { publicId: DEMO.dog, sourceTypes: ['mp4'], info: { title: 'Dog', subtitle: 'A dog', description: 'A dog runs' } },
  { publicId: 'snow_horses' },
  { publicId: DEMO.seaTurtle, title: 'Turtle' },
  { publicId: 'elephants' },
  { publicId: 'kitten' },
];

const OPTIONS = { controls: true, autoShowRecommendations: true } as const;

/** A layer with the controls on the MP4 of `sea_turtle`, with its recommendations shown at the end. */
function load(recommendations: SourceOptions['recommendations']): MountedLayer {
  const mounted = mountLayer(OPTIONS);
  mounted.layer.source(DEMO.seaTurtle, { sourceTypes: ['mp4'], recommendations });
  return mounted;
}

const screenOf = ({ root }: MountedLayer): HTMLElement | null => root.querySelector('.cld-recommendations');
const popupOf = (mounted: MountedLayer): HTMLElement | null | undefined => screenOf(mounted)?.closest('.media-dialog-popup');
const shown = (mounted: MountedLayer): boolean => screenOf(mounted)?.checkVisibility() ?? false;
const titles = (mounted: MountedLayer): string[] => [...(screenOf(mounted)?.querySelectorAll('.cld-recommendation-title') ?? [])].map(nameOf);

/** Plays the last two seconds of the source, to its end. */
async function end({ media }: MountedLayer): Promise<void> {
  await expect.poll(() => media.readyState, LIVE).toBeGreaterThanOrEqual(HTMLMediaElement.HAVE_METADATA);
  // Paused for the seek, and not too near the end: Firefox can stall for seconds after a seek of playing media, or
  // close to the end of this file
  media.pause();
  media.currentTime = media.duration - 2;
  await new Promise((resolve) => media.addEventListener('seeked', resolve, { once: true }));
  await media.play();
  await expect.poll(() => media.ended, LIVE).toBe(true);
}

describe('recommendations end screen', () => {
  it('shows four items at the end in a named dialog: the first with its subtitle and description, the others as tiles', LIVE_TEST, async () => {
    const mounted = load(ITEMS);
    await end(mounted);
    await expect.poll(() => shown(mounted), LIVE).toBe(true);

    const popup = popupOf(mounted) as HTMLElement;
    // Named by its hidden title, a Video.js text
    expect([popup.getAttribute('role'), nameOf(popup)]).toEqual(['dialog', 'Recommended videos']);
    expect(popup.querySelector('.media-dialog-title media-text')?.getAttribute('token')).toBe('recommendations.title');
    // The title, else the public ID; each item one button
    expect(titles(mounted)).toEqual(['Dog', 'snow_horses', 'Turtle', 'elephants']);
    expect([...popup.querySelectorAll('.cld-recommendation-title')].every((button) => (button as HTMLButtonElement).type === 'button')).toBe(true);
    expect([...popup.querySelectorAll('.cld-recommendation-subtitle, .cld-recommendation-description')].map(({ textContent }) => textContent)).toEqual(['A dog', 'A dog runs']);
    // Decorative posters: the first for the player's width, the tiles for 300 CSS pixels
    const posters = [...popup.querySelectorAll('img')];
    expect(posters.map(({ alt }) => alt)).toEqual(['', '', '', '']);
    expect(new Set(posters.map(({ src }) => src)).size).toBe(4);
    expect(posters.map(({ src }) => src.includes('w_300'))).toEqual([false, true, true, true]);
    // A full overlay over the video: the center buttons go
    expect((mounted.root.querySelector('.video-controls-center') as HTMLElement).checkVisibility()).toBe(false);
  });

  it('loads and plays an item on a click; the next source removes the screen', LIVE_TEST, async () => {
    const mounted = load(ITEMS);
    await end(mounted);
    await expect.poll(() => shown(mounted), LIVE).toBe(true);
    // The title button covers its item: the poster is part of it
    const item = screenOf(mounted)?.querySelector('.cld-recommendation') as HTMLElement;
    const { left, top, width, height } = (item.querySelector('.cld-recommendation-poster') as HTMLElement).getBoundingClientRect();
    const button = item.querySelector('.cld-recommendation-title') as HTMLElement;
    expect(document.elementFromPoint(left + width / 2, top + height / 2)).toBe(button);
    await userEvent.click(button);
    expect(mounted.layer.state.currentPublicId).toBe(DEMO.dog);
    expect(screenOf(mounted)).toBeNull();
    await expect.poll(() => mounted.media.paused, LIVE).toBe(false);
  });

  it('goes on a replay and on `Escape`, and shows again at the next end; the controls hide while it shows (v4)', LIVE_TEST, async () => {
    const mounted = load(ITEMS);
    const controls = (): boolean => (mounted.root.querySelector('.video-controls-bottom') as HTMLElement).checkVisibility();
    await end(mounted);
    await expect.poll(() => shown(mounted), LIVE).toBe(true);
    expect(controls()).toBe(false);
    await mounted.media.play();
    await expect.poll(() => shown(mounted), LIVE).toBe(false);
    expect(controls()).toBe(true);

    await end(mounted);
    await expect.poll(() => shown(mounted), LIVE).toBe(true);
    (popupOf(mounted) as HTMLElement).focus();
    await userEvent.keyboard('{Escape}');
    expect(shown(mounted)).toBe(false);
    expect(controls()).toBe(true);
  });

  it('takes the items from a function, also async', LIVE_TEST, async () => {
    const mounted = load(async () => [ITEMS[2] as SourceOptions]);
    await end(mounted);
    await expect.poll(() => titles(mounted), LIVE).toEqual(['Turtle']);
  });

  it('shows nothing for an empty list, or for a list that comes after the next source', LIVE_TEST, async () => {
    const empty = load(() => []);
    await end(empty);

    let answer: ((items: SourceOptions[]) => void) | undefined;
    const stale = load(() => new Promise((resolve) => (answer = resolve)));
    await expect.poll(() => answer, LIVE).toBeDefined();
    stale.layer.source(DEMO.dog, { sourceTypes: ['mp4'] });
    answer?.(ITEMS);
    await end(stale);
    // The overlay code never made an overlay
    expect([empty.root, stale.root].map((root) => root.querySelector('.cld-overlay'))).toEqual([null, null]);
  });

  it('in a playlist that auto-advances, goes with the item when the next one loads', LIVE_TEST, async () => {
    const mounted = mountLayer(OPTIONS);
    const { layer } = mounted;
    const load = (item: SourceOptions & { publicId: string }, play: boolean): void => {
      layer.source(item.publicId, item);
      if (play) layer.play();
    };
    const playlist = new PlaylistController({ player: null, load, created: () => {} }, { autoAdvance: 1 });
    layer.attachPlaylist(playlist);
    playlist.ready([{ publicId: DEMO.seaTurtle, sourceTypes: ['mp4'], recommendations: ITEMS }, { publicId: DEMO.dog, sourceTypes: ['mp4'] }]);
    await end(mounted);
    await expect.poll(() => shown(mounted), LIVE).toBe(true);
    await expect.poll(() => layer.state.currentPublicId, LIVE).toBe(DEMO.dog);
    expect(screenOf(mounted)).toBeNull();
  });
});
