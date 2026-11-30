// The time slider draws its track, buffer and fill without the chapters element (it loads with its feature).
import { afterEach, expect, it } from 'vitest';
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
});
