// A layer module that does not load (log.md §11). Its own file: a loaded module stays for the whole page.
import { afterEach, expect, it, vi } from 'vitest';
import { player, videoPlayer } from '../../../src/shell/factories.ts';
import { setLoaders } from '../../../src/shell/load-player.ts';
import { addVideo, cleanPage, fakeLayerModule, fakePosterModule, layers, nextEvent, realModules } from '../helpers/shell.ts';

let offline = true;
let optionsOffline = true;
setLoaders({
  player: () => (offline ? Promise.reject(new Error('offline')) : Promise.resolve(fakeLayerModule)),
  poster: () => Promise.resolve(fakePosterModule),
  options: () => (optionsOffline ? Promise.reject(new Error('offline')) : realModules.options()),
  report: () => Promise.reject(new Error('not used')),
  config: realModules.config,
  schedule: () => Promise.reject(new Error('not used')),
  playlist: () => Promise.reject(new Error('not used')),
});

afterEach(() => {
  vi.restoreAllMocks();
  cleanPage();
});

// [qa:options-on-demand/options-load-failure-is-reported risk:high]
it('emits error 10 when the options code does not load, and player() rejects', async () => {
  vi.spyOn(console, 'error').mockImplementation(() => {});
  const failed = videoPlayer(addVideo(), { cloudName: 'demo' });
  expect((await nextEvent(failed, 'error')).eventData).toEqual({ code: 10, message: 'The player files did not load' });
  await expect(player(addVideo(), { cloudName: 'demo' })).rejects.toThrow('offline');
  expect(layers).toEqual([]);
  optionsOffline = false;
});

it('emits error 10 when the player files do not load, and the next player tries again', async () => {
  vi.spyOn(console, 'error').mockImplementation(() => {});
  const first = videoPlayer(addVideo(), { cloudName: 'demo' });
  const ready = vi.fn();
  first.on('ready', ready);

  expect((await nextEvent(first, 'error')).eventData).toEqual({ code: 10, message: 'The player files did not load' });
  expect(ready).not.toHaveBeenCalled();
  offline = false;
  const second = videoPlayer(addVideo(), { cloudName: 'demo' });
  await nextEvent(second, 'ready');
  expect(layers.map((layer) => layer.init.root)).toEqual([second.el()]);
});
