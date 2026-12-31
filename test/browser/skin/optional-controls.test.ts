// The controls that v4 showed only on request (T088, T089): the 10-second jump buttons and the picture-in-picture button.
import { afterEach, describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import { DEMO, LIVE, LIVE_TEST, type MountedLayer, mountLayer, unmountLayers } from '../helpers/layer.ts';

afterEach(unmountLayers);

const names = ({ root }: MountedLayer, selector: string): string[] =>
  [...root.querySelectorAll(selector)].map((element) => element.getAttribute('aria-label') ?? '');

/** A layer with the controls, loading the MP4 of `sea_turtle`. */
function load(options = {}): MountedLayer {
  const mounted = mountLayer({ controls: true, ...options });
  mounted.layer.source(DEMO.seaTurtle, { sourceTypes: ['mp4'] });
  return mounted;
}

describe('jump buttons (showJumpControls)', () => {
  it('are not there by default (v4)', () => {
    expect(names(load(), 'media-seek-button')).toEqual([]);
  });

  it('jump 10 seconds back and forward with the keyboard', LIVE_TEST, async () => {
    const mounted = load({ showJumpControls: true });
    await expect.poll(() => names(mounted, 'media-seek-button'), LIVE).toEqual(['Seek backward 10 seconds', 'Seek forward 10 seconds']);
    // The Compat skin shows them once playback starts
    await mounted.media.play();
    mounted.media.pause();
    const start = mounted.media.currentTime;
    const [back, forward] = mounted.root.querySelectorAll<HTMLElement>('media-seek-button') as unknown as [HTMLElement, HTMLElement];
    await expect.poll(() => getComputedStyle(forward).visibility, LIVE).toBe('visible');
    forward.focus();
    await userEvent.keyboard('{Enter}');
    await expect.poll(() => mounted.media.currentTime, LIVE).toBeCloseTo(start + 10, 1);
    back.focus();
    await userEvent.keyboard(' ');
    await expect.poll(() => mounted.media.currentTime, LIVE).toBeCloseTo(start, 1);
  });
});

describe('picture-in-picture button (pictureInPictureToggle)', () => {
  it('is not there by default (v4)', () => {
    expect(names(load(), 'media-pip-button')).toEqual([]);
  });

  it('is there on request, with a name', async () => {
    const mounted = load({ pictureInPictureToggle: true });
    await expect.poll(() => names(mounted, 'media-pip-button'), LIVE).toEqual(['Enter picture-in-picture']);
  });
});

describe('fullscreen button (controlBar.fullscreenToggle)', () => {
  it('is there by default', () => {
    expect(load().root.querySelectorAll('media-fullscreen-button')).toHaveLength(1);
  });

  it('[qa:VIDEO-21579/fullscreen-toggle-hidden risk:medium] is gone with fullscreenToggle: false (the cld-adaptive-stream profile)', () => {
    expect(load({ controlBar: { fullscreenToggle: false } }).root.querySelectorAll('media-fullscreen-button')).toHaveLength(0);
  });
});
