// `playbackRates` (T085) on live `demo` media: the speed button and its menu, as v4.
import { afterEach, describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import { DEMO, LIVE, LIVE_TEST, type MountedLayer, mountLayer, unmountLayers } from '../helpers/layer.ts';

afterEach(unmountLayers);

const speedButtons = (mounted: MountedLayer): NodeListOf<HTMLElement> => mounted.root.querySelectorAll('media-playback-rate-button');
const rateItems = (mounted: MountedLayer): string[] =>
  [...mounted.root.querySelectorAll('media-playback-rate-radio-group media-menu-radio-item')].map((item) => item.textContent?.trim() ?? '');

/** A layer with the controls, loading the MP4 of `sea_turtle`. */
function load(options = {}): MountedLayer {
  const mounted = mountLayer({ controls: true, ...options });
  mounted.layer.source(DEMO.seaTurtle, { sourceTypes: ['mp4'] });
  return mounted;
}

describe('playbackRates', () => {
  it('adds no speed button without rates (v4)', LIVE_TEST, async () => {
    const mounted = load();
    await expect.poll(() => mounted.media.readyState, LIVE).toBeGreaterThanOrEqual(HTMLMediaElement.HAVE_METADATA);
    expect(speedButtons(mounted)).toHaveLength(0);
  });

  it('lists the given rates and sets the chosen one with the keyboard', LIVE_TEST, async () => {
    const mounted = load({ playbackRates: [0.5, 1, 2] });
    await expect.poll(() => rateItems(mounted), LIVE).toHaveLength(3);
    // The Compat skin shows the control bar once playback starts
    await mounted.media.play();
    const [button] = speedButtons(mounted) as unknown as [HTMLElement];
    await expect.poll(() => getComputedStyle(button).visibility, LIVE).toBe('visible');
    // The menu links its trigger and writes the rate into it
    await expect.poll(() => button.getAttribute('aria-haspopup'), LIVE).toBe('menu');
    expect(button.textContent?.trim()).toBe('1×');
    button.focus();
    await userEvent.keyboard('{Enter}'); // opens, on the current rate
    const focusedRate = (): string | null | undefined => document.activeElement?.getAttribute('data-rate');
    await expect.poll(focusedRate, LIVE).toBe('1');
    await userEvent.keyboard('{ArrowDown}');
    await expect.poll(focusedRate, LIVE).toBe('2');
    await userEvent.keyboard('{Enter}');
    await expect.poll(() => mounted.media.playbackRate, LIVE).toBe(2);
    expect(button.textContent?.trim()).toBe('2×');
  });
});
