// Many players on one page stay independent (FR-026), with a fake layer.
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { defineElement, type CldVideoPlayer } from '../../../src/shell/element.ts';
import { videoPlayers } from '../../../src/shell/factories.ts';
import type { VideoPlayer } from '../../../src/shell/video-player.ts';
import { addVideo, cleanPage, layers, nextEvent, page, resetFakeModules, useFakeModules, type FakeLayer } from '../helpers/shell.ts';

useFakeModules();
defineElement();

beforeEach(resetFakeModules);
afterEach(() => {
  vi.restoreAllMocks();
  cleanPage();
});

/** Three `<video>` players and one `<cld-video-player>`, each ready, with its own layer. */
async function fourPlayers(): Promise<Array<{ player: VideoPlayer; layer: FakeLayer }>> {
  addVideo({ class: 'many', 'data-cld-public-id': 'sea_turtle', muted: '' });
  addVideo({ class: 'many', 'data-cld-public-id': 'dog' });
  addVideo({ class: 'many', 'data-cld-public-id': 'elephants' });
  const element = document.createElement('cld-video-player') as CldVideoPlayer;
  element.setAttribute('video-config', 'false');
  element.setAttribute('public-id', 'sea_turtle');
  page().append(element);
  const players = [...videoPlayers('.many', { cloudName: 'demo' }), element.player as VideoPlayer];
  await Promise.all(players.map((player) => nextEvent(player, 'ready')));
  return players.map((player) => ({ player, layer: layers.find((layer) => layer.init.root === player.el()) as FakeLayer }));
}

it('gives each player its own root, media, options and layer', async () => {
  const all = await fourPlayers();

  expect(new Set(all.map(({ layer }) => layer)).size).toBe(4);
  expect(new Set(all.map(({ layer }) => layer.init.media)).size).toBe(4);
  expect(all.map(({ player }) => player.options?.publicId)).toEqual(['sea_turtle', 'dog', 'elephants', 'sea_turtle']);
  expect(all.map(({ player }) => player.options?.muted)).toEqual([true, false, false, false]);
});

it('sends calls only to the layer of the player they were made on', async () => {
  const [a, b, c, d] = await fourPlayers();
  a?.player.play();
  b?.player.mute();
  d?.player.seek(4);

  expect([a, b, c, d].map((item) => item?.layer.calls)).toEqual([[['play']], [['setMuted', true]], [], [['seek', 4]]]);
});

it('sends events only to the listeners of the player that emitted them', async () => {
  const all = await fourPlayers();
  const heard = all.map(() => vi.fn());
  all.forEach(({ player }, index) => player.on('play', heard[index] as () => void));
  all[1]?.layer.init.emit('play');

  expect(heard.map((handler) => handler.mock.calls.length)).toEqual([0, 1, 0, 0]);
});

it('leaves the other players working when one is disposed', async () => {
  const [a, b, c, d] = await fourPlayers();
  b?.player.dispose();
  a?.player.pause();
  c?.player.pause();
  d?.player.pause();

  expect(b?.player.el().isConnected).toBe(false);
  expect([a, b, c, d].map((item) => item?.layer.calls)).toEqual([[['pause']], [['dispose']], [['pause']], [['pause']]]);
  expect([a, c, d].every((item) => item?.player.el().isConnected)).toBe(true);
});
