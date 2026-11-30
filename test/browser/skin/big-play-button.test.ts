// `bigPlayButton` (T085, v4): `true` keeps the skin's center play button, `false` removes it, and `init` shows it
// until each source starts.
import { afterEach, describe, expect, it } from 'vitest';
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
  it('removes the big play button when false', () => {
    expect(bigPlay(mountLayer({ controls: true, bigPlayButton: false }))).toBeNull();
  });

  it('keeps the big play button after the start when true (the default)', LIVE_TEST, async () => {
    const mounted = await playing({});
    expect(shown(mounted)).toBe(true);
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
