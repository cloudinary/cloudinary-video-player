// A feature whose teardown throws (T111: the analytics library throws when it stops a view that never started): the
// layer reports it, and the next source and dispose still run.
import { afterEach, expect, it, vi } from 'vitest';
import { FEATURES, type FeatureLoader } from '../../../src/player/features.ts';
import { DEMO, mountLayer, unmountLayers } from '../helpers/layer.ts';

const features = FEATURES as Record<string, FeatureLoader>;

afterEach(() => {
  delete features.broken;
  unmountLayers();
  vi.restoreAllMocks();
});

it('loads the next source and disposes when a feature teardown throws', async () => {
  const reported = vi.spyOn(window, 'reportError').mockImplementation(() => {});
  const setUps: string[] = [];
  features.broken = () =>
    Promise.resolve({
      setup: ({ source }) => {
        setUps.push(source.publicId ?? '');
        return () => {
          throw new Error('broken');
        };
      },
    });
  const { layer } = mountLayer({ preload: 'none' });
  layer.source(DEMO.dog, { sourceTypes: ['mp4'] });
  await expect.poll(() => setUps).toEqual([DEMO.dog]);

  layer.source(DEMO.seaTurtle, { sourceTypes: ['mp4'] });
  await expect.poll(() => setUps).toEqual([DEMO.dog, DEMO.seaTurtle]);
  layer.dispose();
  expect([layer.state.currentPublicId, layer.videojs.isConnected, reported.mock.calls.length]).toEqual([DEMO.seaTurtle, false, 2]);
});
