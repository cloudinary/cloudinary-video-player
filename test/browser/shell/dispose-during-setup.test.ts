// dispose() during setup never creates the layer (contracts/public-api.md §2: "Cancels setup, aborts
// fetches, drops the queue"). Its own file: the layer module below stays pending until a test resolves it.
import { afterEach, expect, it, vi } from 'vitest';
import { setLoaders } from '../../../src/shell/load-player.ts';
import { startPlayer, videoPlayer } from '../../../src/shell/factories.ts';
import type { LayerModule } from '../../../src/shell/types.ts';
import type { VideoPlayer } from '../../../src/shell/video-player.ts';
import { addVideo, cleanPage, fakeLayerModule, fakePosterModule, layers, nextEvent, nextTask, realModules, stubVideoService } from '../helpers/shell.ts';

let resolveLayerModule: (module: LayerModule) => void = () => {};
const layerModule = new Promise<LayerModule>((resolve) => (resolveLayerModule = resolve));
const loadLayer = vi.fn(() => layerModule);
setLoaders({ ...realModules, player: loadLayer, poster: () => Promise.resolve(fakePosterModule) });

afterEach(() => {
  vi.restoreAllMocks();
  cleanPage();
});

/** Every event `player` emits, by type. */
function recordEvents(player: VideoPlayer): string[] {
  const types: string[] = [];
  for (const type of ['playerload', 'ready', 'error', 'dispose'] as const) player.on(type, () => types.push(type));
  return types;
}

it('right after creation: no layer, and only `dispose`', async () => {
  const player = videoPlayer(addVideo(), { cloudName: 'demo' });
  const types = recordEvents(player);
  player.play();
  player.dispose();
  await nextTask();

  expect(loadLayer).not.toHaveBeenCalled();
  expect(types).toEqual(['dispose']);
});

it('while the saved configuration loads: sends no request and creates no layer', async () => {
  const requests = stubVideoService();
  const video = addVideo();
  const { player, applied } = startPlayer(video, { cloudName: 'demo', publicId: 'sea_turtle' }, true);
  const types = recordEvents(player);
  player.play();
  player.dispose();
  await applied;
  await nextTask();

  expect(requests).toEqual([]);
  expect(loadLayer).not.toHaveBeenCalled();
  expect(types).toEqual(['dispose']);
});

it('while the saved configuration request runs: aborts it and creates no layer', async () => {
  const requests = stubVideoService();
  const { player, applied } = startPlayer(addVideo(), { cloudName: 'demo', publicId: 'sea_turtle' }, true);
  const types = recordEvents(player);
  await expect.poll(() => requests.length).toBe(1);
  player.dispose();
  await applied;
  await nextTask();

  expect(requests[0]?.signal?.aborted).toBe(true);
  expect(loadLayer).not.toHaveBeenCalled();
  expect(types).toEqual(['dispose']);
});

// [qa:options-on-demand/lazy-loads-no-player-files risk:high]
it('a lazy player does not load the layer before it opens', async () => {
  for (const [attributes, options] of [
    [{}, { lazy: true }],
    [{ 'data-cld-lazy': 'true' }, {}],
    [{ 'data-cld-source': '{"publicId":"dog","lazy":true}' }, {}],
  ] as const) {
    const player = videoPlayer(addVideo(attributes), { cloudName: 'demo', ...options });
    await expect.poll(() => player.el().querySelector('.cld-lazy')).not.toBeNull();
    player.dispose();
  }
  expect(loadLayer).not.toHaveBeenCalled();
});

it('while the layer module loads: creates no layer once it arrives', async () => {
  const player = videoPlayer(addVideo(), { cloudName: 'demo' });
  const types = recordEvents(player);
  player.play();
  await vi.waitFor(() => expect(loadLayer).toHaveBeenCalledOnce());
  player.dispose();
  resolveLayerModule(fakeLayerModule);
  // A later player waits for the same module: once it is ready, the first one has seen the module too
  const witness = videoPlayer(addVideo(), { cloudName: 'demo' });
  await nextEvent(witness, 'ready');

  expect(layers.map((layer) => layer.init.root)).toEqual([witness.el()]);
  expect(types).toEqual(['dispose']);
});
