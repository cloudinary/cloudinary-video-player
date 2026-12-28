// A feature whose teardown throws (T111: the analytics library throws when it stops a view that never started): the
// layer reports it, and the next source and dispose still run.
import { afterEach, expect, it, vi } from 'vitest';
import { normalizeOptions } from '../../../src/core/options/normalize.ts';
import { createLayer } from '../../../src/player/create.ts';
import { FEATURES, type FeatureLoader } from '../../../src/player/features.ts';
import type { Emit } from '../../../src/shell/types.ts';
import { DEMO, mountLayer, unmountLayers } from '../helpers/layer.ts';

const features = FEATURES as Record<string, FeatureLoader>;

afterEach(() => {
  delete features.broken;
  unmountLayers();
  vi.restoreAllMocks();
});

it('does not set up a feature whose module loads after the source changed', async () => {
  const setUps: string[] = [];
  const loads: Array<() => void> = [];
  features.broken = () =>
    new Promise((resolve) => {
      loads.push(() => resolve({ setup: ({ source }) => void setUps.push(source.publicId ?? '') }));
    });
  const { layer } = mountLayer({ preload: 'none' });
  layer.source(DEMO.dog, { sourceTypes: ['mp4'] });
  layer.source(DEMO.seaTurtle, { sourceTypes: ['mp4'] });
  for (const load of loads) load();

  await expect.poll(() => setUps).toContain(DEMO.seaTurtle);
  expect(setUps).toEqual([DEMO.seaTurtle]);
});

it('does not load the source of the options when a queued `source()` replaces it', () => {
  const root = document.body.appendChild(document.createElement('div'));
  const emitted: string[] = [];
  const layer = createLayer({
    root, media: root.appendChild(document.createElement('video')), replaced: true,
    options: normalizeOptions([{ cloudName: DEMO.cloudName, publicId: DEMO.dog, preload: 'none', cloudinaryAnalytics: false }]),
    emit: ((type: string) => void emitted.push(type)) as Emit,
  });
  layer.source(DEMO.seaTurtle, { sourceTypes: ['mp4'] });
  expect([layer.state.currentPublicId, emitted.filter((type) => type === 'sourcechanged').length]).toEqual([DEMO.seaTurtle, 1]);
  layer.dispose();
  root.remove();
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
