// The time slider draws its track, buffer and fill without the chapters element (it loads with its feature).
import { afterEach, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import { DEMO, LIVE, LIVE_TEST, mountLayer, unmountLayers } from '../helpers/layer.ts';

afterEach(unmountLayers);

const width = (element: Element | null): number => (element ? element.getBoundingClientRect().width : 0);

it('fills the track up to the current time', LIVE_TEST, async () => {
  const { root, media, layer } = mountLayer({ controls: true });
  layer.source(DEMO.seaTurtle, { sourceTypes: ['mp4'] });
  await expect.poll(() => media.readyState, LIVE).toBeGreaterThanOrEqual(HTMLMediaElement.HAVE_METADATA);
  media.currentTime = media.duration / 2;
  const track = root.querySelector('.media-time-slider-track');
  const fill = root.querySelector('.media-time-slider-fill');
  expect(width(track)).toBeGreaterThan(100);
  await expect.poll(() => width(fill) / width(track), LIVE).toBeCloseTo(0.5, 1);
  // From one end of the track to the other, as v4 (the thumb's width does not shift it)
  media.currentTime = 0;
  await expect.poll(() => width(fill), LIVE).toBe(0);
  media.currentTime = media.duration;
  await expect.poll(() => width(fill), LIVE).toBeCloseTo(width(track), 0);
});

const frame = (): Promise<number> => new Promise((resolve) => requestAnimationFrame(resolve));

// Video.js 10 counts a paused video at 0:00 as not started, and the skin hides the control bar before the start
it('keeps the control bar and the focus when Home seeks a paused video to the start [qa:VIDEO-21422/home-key-keeps-controls-and-focus risk:high]', LIVE_TEST, async () => {
  const { root, media, layer } = mountLayer({ controls: true });
  layer.source(DEMO.seaTurtle, { sourceTypes: ['mp4'] });
  await media.play();
  media.pause();
  const thumb = root.querySelector('.video-controls-bottom .media-time-slider-thumb') as HTMLElement;
  thumb.focus();
  await userEvent.keyboard('{Home}');
  await expect.poll(() => root.querySelector('.video-controls-content')?.hasAttribute('data-started'), LIVE).toBe(false);
  await frame();
  await frame();
  // The bar can still fade in after the play: assert where its transitions end
  const element = root.querySelector('.video-controls-video-bottom') as HTMLElement;
  await expect.poll(() => element.getAnimations().length, LIVE).toBe(0);
  const bar = getComputedStyle(element);
  expect(media.currentTime).toBe(0);
  expect([bar.visibility, bar.opacity]).toEqual(['visible', '1']);
  expect(document.activeElement).toBe(thumb);
});

// F5: the preview shows the pointer time, which a Tab focus does not move (0:00 in Firefox): it shows from the first key
// [qa:v5-qa-blitz/seek-preview-only-after-seeking-key risk:high]
it('shows the seek preview on keyboard focus only once a key moves the time, at the new time', LIVE_TEST, async () => {
  const { root, media, layer } = mountLayer({ controls: true });
  layer.source(DEMO.seaTurtle, { sourceTypes: ['mp4'] });
  await media.play();
  media.pause();
  media.currentTime = 5;
  await expect.poll(() => media.seeking, LIVE).toBe(false);
  const slider = root.querySelector('.video-controls-bottom .media-time-slider') as HTMLElement;
  const preview = slider.querySelector('.media-time-slider-preview') as HTMLElement;
  const shown = (): boolean => getComputedStyle(preview).opacity !== '0';

  const before = Object.assign(document.createElement('button'), { textContent: 'Before' });
  slider.before(before);
  before.focus();
  await userEvent.keyboard('{Tab}');
  expect(document.activeElement).toBe(slider.querySelector('.media-time-slider-thumb'));
  await frame();
  expect(shown()).toBe(false);

  await userEvent.keyboard('{ArrowRight}');
  await expect.poll(shown, LIVE).toBe(true);
  await expect.poll(() => media.seeking, LIVE).toBe(false);
  const time = Math.floor(media.currentTime);
  expect(media.currentTime).toBeGreaterThan(5);
  expect(preview.querySelector('.media-time-slider-value')?.textContent).toBe(`0:${String(time).padStart(2, '0')}`);
  before.remove();
});
