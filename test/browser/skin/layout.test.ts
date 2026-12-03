// The v4 layout (FR-040): one control bar under the time slider. Every control that shows fits in the bar, also on a
// narrow player, and none covers another.
import { afterEach, describe, expect, it } from 'vitest';
import { DEMO, LIVE, LIVE_TEST, mountLayer, unmountLayers } from '../helpers/layer.ts';

afterEach(unmountLayers);

describe('layout', () => {
  for (const width of [640, 320, 240]) {
    it(`keeps every shown control in the control bar at ${width} px`, LIVE_TEST, async () => {
      const mounted = mountLayer({ controls: true, showJumpControls: true, pictureInPictureToggle: true, playbackRates: [1, 2] });
      mounted.root.style.width = `${width}px`;
      mounted.layer.source(DEMO.seaTurtle, { sourceTypes: ['mp4'] });
      await mounted.media.play();
      mounted.media.pause();
      await expect.poll(() => mounted.root.querySelector('.media-playback-rate-button'), LIVE).not.toBeNull();

      const bar = (mounted.root.querySelector('.video-controls-row') as HTMLElement).getBoundingClientRect();
      const controls = [...mounted.root.querySelectorAll<HTMLElement>('.video-controls-row :is(.media-button, .media-time-group)')]
        .filter((control) => control.checkVisibility())
        .map((control) => ({ name: control.getAttribute('aria-label') ?? control.className, rect: control.getBoundingClientRect() }))
        .sort((a, b) => a.rect.left - b.rect.left);

      expect(controls.length).toBeGreaterThan(3);
      for (const [index, { name, rect }] of controls.entries()) {
        expect(rect.left, name).toBeGreaterThanOrEqual(bar.left - 0.5);
        expect(rect.right, name).toBeLessThanOrEqual(bar.right + 0.5);
        const next = controls[index + 1];
        if (next) expect(rect.right, `${name} / ${next.name}`).toBeLessThanOrEqual(next.rect.left + 0.5);
      }
    });
  }
});
