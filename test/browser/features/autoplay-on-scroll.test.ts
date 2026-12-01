// Autoplay on scroll (T109, v4 `autoplayMode: 'on-scroll'`) on the real layer: play in view, pause out of view, no
// pause while floating, and no scroll control once something else played or paused the player.
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import type { PlayerOptions } from '../../../src/core/options/types.ts';
import type { FeatureModule } from '../../../src/player/context.ts';
import { FEATURES, type FeatureLoader } from '../../../src/player/features.ts';
import { DEMO, LIVE, LIVE_TEST, type MountedLayer, mountLayer, unmountLayers } from '../helpers/layer.ts';

const features = FEATURES as Record<string, FeatureLoader>;
const loadFeature = features.autoplayOnScroll as FeatureLoader;

// A page taller than the viewport, with the player under it
let spacer: HTMLElement;
beforeEach(() => {
  spacer = Object.assign(document.createElement('div'), { style: `height: ${2 * window.innerHeight}px` });
  document.body.prepend(spacer);
});
afterEach(() => {
  features.autoplayOnScroll = loadFeature;
  unmountLayers();
  spacer.remove();
  window.scrollTo(0, 0);
});

/** A small player (so that all of it fits in the viewport) that loads the MP4 of `dog`, with its metadata. */
async function load(options: PlayerOptions = {}): Promise<MountedLayer> {
  const mounted = mountLayer({ controls: true, autoplayMode: 'on-scroll', ...options });
  mounted.root.style.width = '320px';
  mounted.layer.source(DEMO.dog, { sourceTypes: ['mp4'] });
  await expect.poll(() => mounted.media.readyState, LIVE).toBeGreaterThanOrEqual(HTMLMediaElement.HAVE_METADATA);
  return mounted;
}

/**
 * Scrolls the player into or out of view, and settles once the browser saw it there and the next frame and the tasks
 * after it ran: the observers of the feature reported by then (an order between observers is not given).
 */
async function scroll({ root }: MountedLayer, into: boolean): Promise<void> {
  if (into) root.scrollIntoView({ block: 'center' });
  else window.scrollTo(0, 0);
  await new Promise<void>((resolve) => {
    const observer = new IntersectionObserver(([entry]) => {
      if ((entry?.intersectionRatio ?? 0) >= 0.5 !== into) return;
      observer.disconnect();
      resolve();
    }, { threshold: 0.5 });
    observer.observe(root);
  });
  await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(resolve))));
}

describe('autoplay on scroll', () => {
  it('plays while half of the player is in view and pauses when it is not, also for the next source', LIVE_TEST, async () => {
    // v4: the mode wins over `autoplay`
    const mounted = await load({ autoplay: true });
    const { media } = mounted;
    expect([media.autoplay, media.paused]).toEqual([false, true]);
    await scroll(mounted, true);
    expect(media.paused).toBe(false);
    await scroll(mounted, false);
    expect(media.paused).toBe(true);
    await scroll(mounted, true);
    expect(media.paused).toBe(false);
    // A new source in view plays, and the scroll still controls it: the feature played it, not the viewer. The
    // feature sets up before the new src here (its module at once), as with a source that waits for its engine.
    // (`import()` gives the module that it loaded for the first source)
    const module = (await loadFeature({ autoplayMode: 'on-scroll' } as never, undefined as never)) as FeatureModule;
    features.autoplayOnScroll = () => Promise.resolve(module);
    mounted.layer.source(DEMO.seaTurtle, { sourceTypes: ['mp4'] });
    await expect.poll(() => !media.paused && media.currentSrc.includes('sea_turtle'), LIVE).toBe(true);
    await scroll(mounted, false);
    expect(media.paused).toBe(true);
  });

  it('keeps playing out of view while the player floats (v4)', LIVE_TEST, async () => {
    const mounted = await load({ floatingWhenNotVisible: 'right' });
    await scroll(mounted, true);
    await scroll(mounted, false);
    expect(mounted.media.paused).toBe(false);
  });

  it('leaves the player alone once the viewer pauses it, also for the next source', LIVE_TEST, async () => {
    const mounted = await load();
    const { media } = mounted;
    await scroll(mounted, true);
    expect(media.paused).toBe(false);
    media.pause();
    await scroll(mounted, false);
    await scroll(mounted, true);
    expect(media.paused).toBe(true);
    mounted.layer.source(DEMO.seaTurtle, { sourceTypes: ['mp4'] });
    await expect.poll(() => media.readyState, LIVE).toBeGreaterThanOrEqual(HTMLMediaElement.HAVE_METADATA);
    await scroll(mounted, false);
    await scroll(mounted, true);
    expect(media.paused).toBe(true);
  });

  it('leaves the player alone once the viewer plays it', LIVE_TEST, async () => {
    const mounted = await load();
    await mounted.media.play();
    await scroll(mounted, true);
    await scroll(mounted, false);
    expect(mounted.media.paused).toBe(false);
  });

  it('never sets the autoplay attribute without `always`; `autoplay` alone does (v4)', () => {
    const attribute = (options: PlayerOptions): boolean => mountLayer(options).media.autoplay;
    expect([
      attribute({ autoplay: true }),
      attribute({ autoplayMode: 'always' }),
      attribute({ autoplay: true, autoplayMode: 'never' }),
      attribute({ autoplay: true, autoplayMode: 'on-scroll' }),
      attribute({}),
    ]).toEqual([true, true, false, false, false]);
  });
});
