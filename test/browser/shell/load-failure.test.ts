// A layer module that does not load (log.md §11). Its own file: a loaded module stays for the whole page.
import { afterEach, expect, it, vi } from 'vitest';
import { videoPlayer } from '../../../src/shell/factories.ts';
import { setLoaders } from '../../../src/shell/load-player.ts';
import { addVideo, cleanPage, fakeLayerModule, fakePosterModule, layers, nextEvent } from '../helpers/shell.ts';

let offline = true;
setLoaders({
  player: () => (offline ? Promise.reject(new Error('offline')) : Promise.resolve(fakeLayerModule)),
  poster: () => Promise.resolve(fakePosterModule),
  report: () => Promise.reject(new Error('not used')),
  config: () => Promise.reject(new Error('not used')),
  schedule: () => Promise.reject(new Error('not used')),
  playlist: () => Promise.reject(new Error('not used')),
});

afterEach(() => {
  vi.restoreAllMocks();
  cleanPage();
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
