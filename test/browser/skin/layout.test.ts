// The v4 layout (FR-040): one control bar under the time slider. Every control that shows fits in the bar, also on a
// narrow player, and none covers another.
import { afterEach, describe, expect, it } from 'vitest';
import '../../../src/shell/shell.css';
import { DEMO, LIVE, LIVE_TEST, mountLayer, unmountLayers } from '../helpers/layer.ts';

afterEach(unmountLayers);

const FOCUS_RING = 4;

describe('layout', () => {
  for (const width of [640, 320, 240]) {
    it(`keeps every shown control in the control bar at ${width} px`, LIVE_TEST, async () => {
      const mounted = mountLayer({ controls: true, showJumpControls: true, pictureInPictureToggle: true, playbackRates: [1, 2] });
      mounted.root.style.width = `${width}px`;
      mounted.layer.source(DEMO.seaTurtle, { sourceTypes: ['mp4'] });
      await mounted.media.play();
      mounted.media.pause();
      await expect.poll(() => mounted.root.querySelector('.media-playback-rate-button'), LIVE).not.toBeNull();

      // Measure the bar at its place: while it shows or hides, it moves by up to 4 px.
      const bottom = mounted.root.querySelector('.video-controls-bottom') as HTMLElement;
      await expect.poll(() => getComputedStyle(bottom).transform, LIVE).toBe('none');

      const player = mounted.root.getBoundingClientRect();
      const bar = (mounted.root.querySelector('.video-controls-row') as HTMLElement).getBoundingClientRect();
      const controls = [...mounted.root.querySelectorAll<HTMLElement>('.video-controls-row :is(.media-button, .media-time-group)')]
        .filter((control) => control.checkVisibility())
        .map((control) => ({ name: control.getAttribute('aria-label') ?? control.className, rect: control.getBoundingClientRect() }))
        .sort((a, b) => a.rect.left - b.rect.left);

      expect(controls.length).toBeGreaterThan(3);
      for (const [index, { name, rect }] of controls.entries()) {
        expect(rect.left, name).toBeGreaterThanOrEqual(bar.left - 0.5);
        expect(rect.right, name).toBeLessThanOrEqual(bar.right + 0.5);
        // The player clips its content: the focus ring (2 px offset, 2 px width) must stay inside it.
        expect(rect.left - player.left, name).toBeGreaterThanOrEqual(FOCUS_RING - 0.5);
        expect(player.right - rect.right, name).toBeGreaterThanOrEqual(FOCUS_RING - 0.5);
        expect(player.bottom - rect.bottom, name).toBeGreaterThanOrEqual(FOCUS_RING - 0.5);
        const next = controls[index + 1];
        if (next) expect(rect.right, `${name} / ${next.name}`).toBeLessThanOrEqual(next.rect.left + 0.5);
      }
    });
  }
});

// One layout for every player (Video.js 10): full width, a 16:9 box until the video gives its ratio.
describe('the player box', () => {
  const loaded = (media: HTMLVideoElement): Promise<void> => expect.poll(() => media.readyState >= HTMLMediaElement.HAVE_METADATA, LIVE).toBe(true);

  it('[qa:VIDEO-21423/aspect-ratio-box-kept-after-load risk:high] aspectRatio 1:1 keeps a square box after loadedmetadata', LIVE_TEST, async () => {
    const mounted = mountLayer({ aspectRatio: '1:1' });
    mounted.layer.source(DEMO.seaTurtle, { sourceTypes: ['mp4'] });
    await loaded(mounted.media);
    expect(mounted.media.videoWidth).not.toBe(mounted.media.videoHeight);
    const { width, height } = mounted.root.getBoundingClientRect();
    expect(height).toBe(width);
  });

  it('[qa:VIDEO-21423/docs-interaction-area risk:low] a player in a centered flex container has a visible size', () => {
    const mounted = mountLayer();
    const flex = document.body.appendChild(document.createElement('div'));
    flex.style.cssText = 'display: flex; justify-content: center; align-items: center; width: 800px';
    mounted.root.style.width = '';
    flex.append(mounted.root);
    expect(mounted.root.getBoundingClientRect()).toMatchObject({ width: 800, height: 450 });
    flex.remove();
  });

  it('[qa:VIDEO-21423/docs-audio risk:medium] an audio source keeps a 16:9 box with the waveform poster', LIVE_TEST, async () => {
    const mounted = mountLayer();
    mounted.layer.source(DEMO.dog, { sourceTypes: ['audio'] });
    await mounted.media.play();
    mounted.media.pause();
    expect(mounted.layer.state.currentPoster).toContain('/fl_waveform/');
    expect(mounted.root.getBoundingClientRect()).toMatchObject({ width: 640, height: 360 });
  });
});
