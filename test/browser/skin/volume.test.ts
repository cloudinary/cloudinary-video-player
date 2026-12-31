// The volume pop-up: the mute button is its trigger, so the pointer over the button opens it, and a click on the
// button only mutes. The keyboard path is in keyboard.test.ts.
import { afterEach, describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import { DEMO, LIVE, LIVE_TEST, mountLayer, unmountLayers } from '../helpers/layer.ts';

afterEach(() => unmountLayers());

describe('volume pop-up', () => {
  // [qa:v5-qa-blitz/volume-popup-stays-on-mute-click risk:medium]
  it('stays open when a click on the mute button mutes', LIVE_TEST, async () => {
    const mounted = mountLayer({ controls: true });
    mounted.layer.source(DEMO.seaTurtle, { sourceTypes: ['mp4'] });
    await mounted.media.play();
    // Paused at 0:00 counts as not started, which hides the bottom bar
    await expect.poll(() => mounted.media.currentTime, LIVE).toBeGreaterThan(0);
    mounted.media.pause();
    const mute = mounted.root.querySelector('.video-controls-bottom .media-mute-button') as HTMLElement;
    // Its `open` changes as soon as a click toggles it, before the fade
    const popup = mounted.root.querySelector('.media-volume-popover-popup') as HTMLElement & { open: boolean };
    const open = (): boolean => popup.open;

    await userEvent.hover(mute);
    await expect.poll(open, LIVE).toBe(true);
    const muted = mounted.media.muted;
    await userEvent.click(mute);
    await expect.poll(() => mounted.media.muted, LIVE).toBe(!muted);
    expect(open()).toBe(true);
  });

  it.each(['mp4', 'hls', 'dash'])('shows a muted %s source as muted, and one click unmutes it', async (sourceType) => {
    const mounted = mountLayer({ controls: true, muted: true });
    mounted.layer.source(DEMO.seaTurtle, { sourceTypes: [sourceType] });
    await expect.poll(() => mounted.count('videoload'), LIVE).toBe(1);
    const mute = mounted.root.querySelector('.video-controls-bottom .media-mute-button') as HTMLElement;
    await expect.poll(() => mute.getAttribute('data-volume-level'), LIVE).toBe('off');

    mute.click();
    await expect.poll(() => mounted.media.muted, LIVE).toBe(false);
  }, LIVE_TEST.timeout);
});
