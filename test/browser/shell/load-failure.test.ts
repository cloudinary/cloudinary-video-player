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

const retryButton = (root: HTMLElement): HTMLButtonElement | null => root.querySelector('.cld-lazy-play');
const failed = { code: 10, message: 'The player files did not load' };

// The last test: a loaded module stays for the whole page
it('emits error 10 when the player files do not load; the lazy play button, loadPlayer() and the next player try again', async () => {
  vi.spyOn(console, 'error').mockImplementation(() => {});
  const withControls = videoPlayer(addVideo(), { cloudName: 'demo', controls: true }).source('sea_turtle');
  const plain = videoPlayer(addVideo(), { cloudName: 'demo' });
  const ready = vi.fn();
  withControls.on('ready', ready);
  plain.on('ready', ready);
  const waiting = [withControls.sourcesByTag('turtles'), plain.loadPlayer()].map((promise) => expect(promise).rejects.toThrow(failed.message));
  const errors = await Promise.all([nextEvent(withControls, 'error'), nextEvent(plain, 'error'), ...waiting]);
  expect([errors[0].eventData, errors[1].eventData]).toEqual([failed, failed]);
  expect(retryButton(plain.el())).toBeNull();

  // Still offline: a new error, and the keyboard focus stays on the button
  retryButton(withControls.el())?.focus();
  retryButton(withControls.el())?.click();
  await nextEvent(withControls, 'error');
  expect(retryButton(withControls.el())).not.toBeNull();
  expect(document.activeElement).toBe(retryButton(withControls.el()));
  expect(ready).not.toHaveBeenCalled();

  offline = false;
  retryButton(withControls.el())?.click();
  await nextEvent(withControls, 'ready');
  expect(retryButton(withControls.el())).toBeNull();
  expect(layers[0]?.calls.map(([name]) => name)).toEqual(['source', 'sourcesByTag', 'play', 'play']);
  // No click: no play
  await plain.loadPlayer();
  expect(layers[1]?.calls).toEqual([]);
  const next = videoPlayer(addVideo(), { cloudName: 'demo' });
  await nextEvent(next, 'ready');
  expect(layers).toHaveLength(3);
});
