// `bigPlayButton` (T085, v4): `true` shows the center play button while paused, `false` removes it, and `init`
// shows it until each source starts.
import { afterEach, describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import { DEMO, LIVE, LIVE_TEST, type MountedLayer, mountLayer, unmountLayers } from '../helpers/layer.ts';

afterEach(unmountLayers);

const bigPlay = (mounted: MountedLayer): HTMLElement | null => mounted.root.querySelector('.video-controls-center-play');
const shown = (mounted: MountedLayer): boolean => getComputedStyle(bigPlay(mounted) as HTMLElement).display !== 'none';

/** A layer with the controls, playing the MP4 of `publicId`. */
async function playing(options: object, publicId: string = DEMO.seaTurtle): Promise<MountedLayer> {
  const mounted = mountLayer({ controls: true, ...options });
  mounted.layer.source(publicId, { sourceTypes: ['mp4'] });
  await mounted.layer.play();
  await expect.poll(() => mounted.media.currentTime, LIVE).toBeGreaterThan(0);
  return mounted;
}

describe('bigPlayButton', () => {
  it('sizes the big play button and the time slider track as v4: 15% of the width, 40 to 90 px; a 3 px track', async () => {
    const mounted = mountLayer({ controls: true });
    const track = mounted.root.querySelector('.media-time-slider-track') as HTMLElement;
    const sizes = [240, 400, 1000].map((width) => {
      mounted.root.style.width = `${width}px`;
      // The layout size: while it shows, the button grows from 90% (a transform)
      return (bigPlay(mounted) as HTMLElement).offsetWidth;
    });
    expect([sizes, getComputedStyle(track).height]).toEqual([[40, 60, 90], '3px']);
  });

  it('removes the big play button when false', () => {
    expect(bigPlay(mountLayer({ controls: true, bigPlayButton: false }))).toBeNull();
  });

  it('hides the big play button while playing and shows it while paused when true (the default, v4)', LIVE_TEST, async () => {
    const mounted = await playing({});
    expect(shown(mounted)).toBe(false);
    mounted.layer.pause();
    await expect.poll(() => shown(mounted), LIVE).toBe(true);
  });

  it('keeps the keyboard focus on a shown control when the big play button starts the video', LIVE_TEST, async () => {
    const mounted = mountLayer({ controls: true });
    mounted.layer.source(DEMO.seaTurtle, { sourceTypes: ['mp4'] });
    (bigPlay(mounted) as HTMLElement).focus();
    await userEvent.keyboard('{Enter}');
    await expect.poll(() => mounted.media.currentTime, LIVE).toBeGreaterThan(0);
    const focused = document.activeElement as HTMLElement;
    expect(mounted.root.contains(focused) && focused.checkVisibility()).toBe(true);
  });

  it('shows the big play button until the source starts when init, and again for the next source', LIVE_TEST, async () => {
    const mounted = mountLayer({ controls: true, bigPlayButton: 'init' });
    expect(shown(mounted)).toBe(true);
    mounted.layer.source(DEMO.seaTurtle, { sourceTypes: ['mp4'] });
    mounted.layer.play();
    await expect.poll(() => shown(mounted), LIVE).toBe(false);
    mounted.layer.pause();
    await expect.poll(() => mounted.media.paused, LIVE).toBe(true);
    expect(shown(mounted)).toBe(false);
    mounted.layer.source(DEMO.dog, { sourceTypes: ['mp4'] });
    await expect.poll(() => shown(mounted), LIVE).toBe(true);
  });
});
