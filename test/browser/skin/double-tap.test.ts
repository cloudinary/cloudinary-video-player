// A double tap on the left or right third of the video seeks 10 seconds (`seekOnDoubleTap`); elsewhere it goes
// fullscreen. By default only touch seeks: a mouse double click goes fullscreen anywhere, as v4.
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { PlayerOptions } from '../../../src/core/options/types.ts';
import { DEMO, LIVE, LIVE_TEST, type MountedLayer, mountLayer, unmountLayers } from '../helpers/layer.ts';

afterEach(() => {
  unmountLayers();
  vi.restoreAllMocks();
});

/** A paused layer with the controls, at second 2 of `sea_turtle` (15 s long). */
async function paused(options: PlayerOptions = {}): Promise<MountedLayer> {
  const mounted = mountLayer({ controls: true, ...options });
  mounted.layer.source(DEMO.seaTurtle, { sourceTypes: ['mp4'] });
  await expect.poll(() => mounted.media.readyState, LIVE).toBeGreaterThanOrEqual(1);
  mounted.media.currentTime = 2;
  await expect.poll(() => mounted.media.currentTime, LIVE).toBe(2);
  return mounted;
}

/** Two quick taps at `x` (0 to 1 of the video width) with a mouse or a finger. */
function doubleTap({ media }: MountedLayer, x: number, pointerType: 'mouse' | 'touch'): void {
  const rect = media.getBoundingClientRect();
  const init = { bubbles: true, button: 0, pointerType, clientX: rect.left + rect.width * x, clientY: rect.top + rect.height / 2 };
  for (let tap = 0; tap < 2; tap++) {
    media.dispatchEvent(new PointerEvent('pointerdown', init));
    media.dispatchEvent(new PointerEvent('pointerup', init));
  }
}

const fullscreen = () => vi.spyOn(Element.prototype, 'requestFullscreen').mockResolvedValue(undefined);

describe('seekOnDoubleTap', () => {
  it('[qa:VIDEO-21423/controls-double-click-fullscreen risk:low] by default a mouse double click at the side goes fullscreen, a double tap seeks', LIVE_TEST, async () => {
    const mounted = await paused();
    const enter = fullscreen();
    doubleTap(mounted, 0.85, 'mouse');
    await expect.poll(() => enter.mock.calls.length, LIVE).toBe(1);
    expect(mounted.media.currentTime).toBe(2);
    doubleTap(mounted, 0.85, 'touch');
    await expect.poll(() => mounted.media.currentTime, LIVE).toBeGreaterThan(2);
    const forward = mounted.media.currentTime;
    doubleTap(mounted, 0.15, 'touch');
    await expect.poll(() => mounted.media.currentTime, LIVE).toBeLessThan(forward);
  });

  it("'all': a mouse double click at the side seeks too (Video.js)", LIVE_TEST, async () => {
    const mounted = await paused({ seekOnDoubleTap: 'all' });
    const enter = fullscreen();
    doubleTap(mounted, 0.85, 'mouse');
    await expect.poll(() => mounted.media.currentTime, LIVE).toBeGreaterThan(2);
    expect(enter).not.toHaveBeenCalled();
  });

  it('a value that is not valid acts as the default', LIVE_TEST, async () => {
    const mounted = await paused({ seekOnDoubleTap: true } as unknown as PlayerOptions);
    const enter = fullscreen();
    doubleTap(mounted, 0.85, 'mouse');
    await expect.poll(() => enter.mock.calls.length, LIVE).toBe(1);
    expect(mounted.media.currentTime).toBe(2);
  });

  it('false: a double tap at the side goes fullscreen', LIVE_TEST, async () => {
    const mounted = await paused({ seekOnDoubleTap: false });
    const enter = fullscreen();
    doubleTap(mounted, 0.85, 'touch');
    await expect.poll(() => enter.mock.calls.length, LIVE).toBe(1);
    expect(mounted.media.currentTime).toBe(2);
  });
});
