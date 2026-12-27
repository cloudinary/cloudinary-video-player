// The v4 look of the default skin: details that the QA comparison with v4 found (square corners, the scrim over the
// control bar, the time text, the speed label and the button order).
import { afterEach, expect, it } from 'vitest';
import '../../../src/shell/shell.css';
import { DEMO, LIVE, LIVE_TEST, type MountedLayer, mountLayer, unmountLayers } from '../helpers/layer.ts';

afterEach(unmountLayers);

/** A started, paused player: the control bar shows. */
async function started(options = {}): Promise<MountedLayer> {
  const mounted = mountLayer({ controls: true, ...options });
  mounted.layer.source(DEMO.seaTurtle, { sourceTypes: ['mp4'] });
  await mounted.media.play();
  // Paused at 0:00 counts as not started, which hides the bottom bar
  await expect.poll(() => mounted.media.currentTime, LIVE).toBeGreaterThan(0);
  mounted.media.pause();
  return mounted;
}

const style = (mounted: MountedLayer, selector: string): CSSStyleDeclaration =>
  getComputedStyle(mounted.root.querySelector(selector) as Element);

it('draws the v4 scrim over the control bar while it shows', LIVE_TEST, async () => {
  const mounted = await started();
  const backdrop = mounted.root.querySelector('.video-controls-backdrop') as HTMLElement;
  expect(getComputedStyle(backdrop).backgroundImage).toMatch(/^linear-gradient/);
  await expect.poll(() => backdrop.checkVisibility({ visibilityProperty: true }), LIVE).toBe(true);
});
it('has square corners, as v4', () => {
  const mounted = mountLayer({ controls: true });
  expect(style(mounted, 'media-container').borderTopLeftRadius).toBe('0px');
});

it('shows the time light, with wide spaces around the "/", and the duration in the full text color (v4, AA)', LIVE_TEST, async () => {
  const mounted = await started();
  const group = style(mounted, '.media-time-group');
  expect([group.fontWeight, group.columnGap, style(mounted, '.media-time-duration-value').opacity]).toEqual(['300', '8px', '1']);
});
