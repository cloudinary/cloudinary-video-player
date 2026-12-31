// A player without controls is a playing box, as v4: a click, a double click or a key on it changes nothing.
import { afterEach, describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import { DEMO, LIVE, LIVE_TEST, type MountedLayer, mountLayer, unmountLayers } from '../helpers/layer.ts';

afterEach(unmountLayers);

/** A playing layer, muted, with `controls`. */
async function playing(controls: boolean): Promise<MountedLayer> {
  const mounted = mountLayer({ controls });
  mounted.layer.source(DEMO.seaTurtle, { sourceTypes: ['mp4'] });
  await mounted.media.play();
  await expect.poll(() => mounted.media.currentTime, LIVE).toBeGreaterThan(0);
  return mounted;
}

describe('no controls', () => {
  it('[qa:VIDEO-21423/no-controls-no-gestures risk:medium] a click, a double click and a key on the video change nothing', LIVE_TEST, async () => {
    const { media, root } = await playing(false);
    await userEvent.click(media);
    await userEvent.dblClick(media);
    root.querySelector('media-player')?.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', code: 'Space', bubbles: true }));
    await userEvent.keyboard('k');
    expect(media.paused).toBe(false);
    expect(document.fullscreenElement).toBeNull();
    // No Tab stop either: Tab from a button before the player goes past it
    const before = Object.assign(document.createElement('button'), { textContent: 'Before the player' });
    root.before(before);
    before.focus();
    await userEvent.tab();
    expect(root.contains(document.activeElement)).toBe(false);
    before.remove();
  });

  it('pauses on a click again once the controls show', LIVE_TEST, async () => {
    const mounted = await playing(false);
    mounted.layer.setControls(true);
    expect((mounted.root.querySelector('media-container') as HTMLElement).tabIndex).toBe(0);
    await userEvent.click(mounted.media);
    await expect.poll(() => mounted.media.paused, LIVE).toBe(true);
  });
});
