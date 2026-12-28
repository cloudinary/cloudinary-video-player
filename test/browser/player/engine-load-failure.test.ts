// The files of an engine do not load (network, CSP): the next rendition plays, as after a media error (FR-013).
import { afterEach, expect, it, vi } from 'vitest';
import { DEMO, LIVE, LIVE_TEST, mountLayer, unmountLayers } from '../helpers/layer.ts';

vi.mock('@videojs/html/media/hlsjs-video', () => {
  throw new Error('blocked');
});

afterEach(() => {
  unmountLayers();
  vi.restoreAllMocks();
});

it('plays the next rendition', LIVE_TEST, async () => {
  const reported = vi.spyOn(window, 'reportError').mockImplementation(() => {});
  const mounted = mountLayer();
  mounted.layer.source(DEMO.seaTurtle, { sourceTypes: ['hls', 'mp4'] });
  await expect.poll(() => mounted.count('videoload'), LIVE).toBe(1);

  expect([mounted.engine(), mounted.count('error'), reported.mock.calls.length]).toEqual(['native', 0, 1]);
});

it('shows the error at once when no rendition is left', LIVE_TEST, async () => {
  vi.spyOn(window, 'reportError').mockImplementation(() => {});
  const mounted = mountLayer();
  mounted.layer.source(DEMO.seaTurtle, { sourceTypes: ['hls'] });
  await expect.poll(() => mounted.count('error'), LIVE).toBe(1);

  expect(mounted.dataOf('error')).toMatchObject([{ code: 6 }]);
});
