// The v4 look of the default skin: details that the QA comparison with v4 found (square corners, the scrim over the
// control bar, the time text, the speed label, the button order and the replay icon).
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

it('shows the speed label in the v4 size, 18 px for "1×", smaller for a longer rate', LIVE_TEST, async () => {
  const mounted = await started({ playbackRates: [1, 1.25] });
  await expect.poll(() => mounted.root.querySelector('.media-playback-rate-button'), LIVE).not.toBeNull();
  const label = mounted.root.querySelector('.media-playback-rate-button-label') as HTMLElement;
  const button = mounted.root.querySelector('.media-playback-rate-button') as HTMLElement;
  await expect.poll(() => label.textContent?.trim(), LIVE).toMatch(/^1\s?[×x]$/);
  expect(Math.round(parseFloat(getComputedStyle(label).fontSize))).toBe(18);
  mounted.media.playbackRate = 1.25;
  await expect.poll(() => label.textContent, LIVE).toContain('1.25');
  expect(label.scrollWidth).toBeLessThanOrEqual(button.clientWidth);
});

it('draws the replay icon with the arrow of the v4 seek buttons', async () => {
  const mounted = mountLayer({ controls: true, showJumpControls: true });
  const svg = (selector: string): string | undefined =>
    (mounted.root.querySelector(selector)?.shadowRoot ?? mounted.root.querySelector(selector))?.querySelector('svg path')?.getAttribute('d')?.split('Z')[0];
  await expect.poll(() => svg('.video-controls-center-play .media-play-button-restart-icon')).toBeDefined();
  expect(svg('.video-controls-center-play .media-play-button-restart-icon')).toBe(svg('[name="seek-backward"]'));
});
