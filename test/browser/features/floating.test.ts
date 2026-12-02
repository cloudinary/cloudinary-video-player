// The floating player (T108, v4 `floatingWhenNotVisible`) on the real layer: once played, the player floats in a bottom
// corner of the window while less than half of it is in view (also when paused), and goes back in view; its place in
// the page stays. Its close button stops floating for the life of the player.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { PlayerOptions, SourceOptions } from '../../../src/core/options/types.ts';
import { FEATURES, type FeatureLoader } from '../../../src/player/features.ts';
import { DEMO, LIVE, LIVE_TEST, type MountedLayer, mountLayer, nameOf, scroll, unmountLayers } from '../helpers/layer.ts';

const MP4: SourceOptions = { sourceTypes: ['mp4'] };

// A page taller than the viewport, with the player under it (`scroll`)
let spacer: HTMLElement;
beforeEach(() => {
  spacer = Object.assign(document.createElement('div'), { style: `height: ${2 * window.innerHeight}px` });
  document.body.prepend(spacer);
});
afterEach(() => {
  vi.restoreAllMocks();
  unmountLayers();
  spacer.remove();
  window.scrollTo(0, 0);
});

const container = ({ root }: MountedLayer): HTMLElement => root.querySelector('media-container') as HTMLElement;
const closeOf = (mounted: MountedLayer): HTMLButtonElement | null => container(mounted).querySelector('.cld-floating-close');
const floats = ({ root }: MountedLayer): boolean => root.classList.contains('cld-floating');
const shown = (element: Element | null): boolean => !!element?.checkVisibility({ visibilityProperty: true, opacityProperty: true });

/** The floating container: its width, and its distance to the window edges (without the scrollbars). */
function place(mounted: MountedLayer): Record<string, number> {
  const box = container(mounted).getBoundingClientRect();
  const { clientWidth, clientHeight } = document.documentElement;
  return {
    width: Math.round(box.width),
    left: Math.round(box.left),
    right: Math.round(clientWidth - box.right),
    bottom: Math.round(clientHeight - box.bottom),
  };
}

/** A player narrower than the window that loads the MP4 of `dog`, with its metadata and its floating feature. */
async function load(options: PlayerOptions = {}): Promise<MountedLayer> {
  const mounted = mountLayer({ controls: true, floatingWhenNotVisible: 'right', ...options });
  mounted.root.style.width = '640px';
  mounted.layer.source(DEMO.dog, MP4);
  await expect.poll(() => mounted.media.readyState, LIVE).toBeGreaterThanOrEqual(HTMLMediaElement.HAVE_METADATA);
  await expect.poll(() => closeOf(mounted), LIVE).not.toBeNull();
  return mounted;
}

/** Plays the player in view, then scrolls it out of view: it floats. */
async function playAndLeave(mounted: MountedLayer): Promise<void> {
  await scroll(mounted, true);
  await mounted.media.play();
  await scroll(mounted, false);
}

describe('floating player', () => {
  it('floats in the bottom right corner once played, while less than half of it is in view, also when paused', LIVE_TEST, async () => {
    const mounted = await load();
    const { root, media } = mounted;
    const height = root.offsetHeight;
    // Out of view, not played yet
    await scroll(mounted, false);
    expect([floats(mounted), shown(closeOf(mounted))]).toEqual([false, false]);

    await playAndLeave(mounted);
    expect([floats(mounted), shown(closeOf(mounted))]).toEqual([true, true]);
    expect(place(mounted)).toMatchObject({ width: 300, right: 20, bottom: 20 });
    // As a mini player: no picture-in-picture, fullscreen or time display
    expect(['.video-controls-top', '.media-time-group'].map((part) => shown(root.querySelector(part)))).toEqual([false, false]);
    // Its place in the page stays
    expect(root.offsetHeight).toBe(height);

    await scroll(mounted, true);
    expect([floats(mounted), shown(closeOf(mounted))]).toEqual([false, false]);
    media.pause();
    await scroll(mounted, false);
    expect(floats(mounted)).toBe(true);
  });

  it('floats in the bottom left corner with `left`', LIVE_TEST, async () => {
    const mounted = await load({ floatingWhenNotVisible: 'left' });
    await playAndLeave(mounted);
    expect(place(mounted)).toMatchObject({ width: 300, left: 20, bottom: 20 });
  });

  it('stays floating across a source change, with one close button shown before the new source plays', LIVE_TEST, async () => {
    const mounted = await load();
    await playAndLeave(mounted);
    mounted.layer.source(DEMO.seaTurtle, MP4);
    await expect.poll(() => mounted.media.currentSrc.includes('sea_turtle'), LIVE).toBe(true);
    expect([floats(mounted), mounted.media.paused, container(mounted).querySelectorAll('.cld-floating-close').length]).toEqual([true, true, 1]);
    expect(shown(closeOf(mounted))).toBe(true);
  });

  it('shows its close button without controls', LIVE_TEST, async () => {
    const mounted = await load({ controls: false });
    await playAndLeave(mounted);
    expect([floats(mounted), shown(closeOf(mounted))]).toEqual([true, true]);
  });

  it('does not float while in fullscreen', LIVE_TEST, async () => {
    const mounted = await load();
    await playAndLeave(mounted);
    // The browser asks for a user action: a stand-in for the fullscreen state
    const fullscreen = vi.spyOn(document, 'fullscreenElement', 'get').mockReturnValue(container(mounted));
    document.dispatchEvent(new Event('fullscreenchange'));
    expect(floats(mounted)).toBe(false);
    fullscreen.mockReturnValue(null);
    document.dispatchEvent(new Event('fullscreenchange'));
    expect(floats(mounted)).toBe(true);
  });

  it('stops floating for the life of the player at its close button; the playback goes on', LIVE_TEST, async () => {
    const mounted = await load();
    const { media } = mounted;
    await playAndLeave(mounted);
    const close = closeOf(mounted) as HTMLButtonElement;
    expect([close.type, nameOf(close)]).toEqual(['button', 'Close']);

    close.click();
    // The focus goes with the player, back in its place, and the page does not scroll to it
    expect([floats(mounted), document.activeElement === container(mounted), window.scrollY, media.paused]).toEqual([false, true, 0, false]);
    await scroll(mounted, true);
    await scroll(mounted, false);
    media.pause();
    await media.play();
    document.dispatchEvent(new Event('fullscreenchange'));
    expect(floats(mounted)).toBe(false);

    mounted.layer.source(DEMO.seaTurtle, MP4);
    await expect.poll(() => media.currentSrc.includes('sea_turtle'), LIVE).toBe(true);
    await playAndLeave(mounted);
    expect([floats(mounted), closeOf(mounted)]).toEqual([false, null]);
  });

  it('loads no chunk with `none` (the default)', () => {
    const loader = (FEATURES as Record<string, FeatureLoader>).floating as FeatureLoader;
    expect(loader({ floatingWhenNotVisible: 'none' } as never, undefined as never)).toBeUndefined();
  });
});
