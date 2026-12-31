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
  // No later call can bring the player: the Promises reject at once
  await expect(failed.loadPlayer()).rejects.toThrow('did not load');
  optionsOffline = false;
});

// The last test: a loaded module stays for the whole page
it('emits error 10 and rejects when the player files do not load; the next player tries again', async () => {
  vi.spyOn(console, 'error').mockImplementation(() => {});
  const failed = { code: 10, message: 'The player files did not load' };
  const first = videoPlayer(addVideo(), { cloudName: 'demo' });
  const ready = vi.fn();
  first.on('ready', ready);
  const waiting = [first.sourcesByTag('turtles'), first.loadPlayer()].map((promise) => expect(promise).rejects.toThrow(failed.message));
  expect((await nextEvent(first, 'error')).eventData).toEqual(failed);
  await Promise.all(waiting);
  offline = false;
  // The failure is final for this player
  await expect(first.loadPlayer()).rejects.toThrow(failed.message);
  expect(ready).not.toHaveBeenCalled();
  const second = videoPlayer(addVideo(), { cloudName: 'demo' });
  await nextEvent(second, 'ready');
  expect(layers.map((layer) => layer.init.root)).toEqual([second.el()]);
});
