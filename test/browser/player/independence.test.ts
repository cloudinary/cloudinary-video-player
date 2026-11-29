// Many real layers on one page stay independent (FR-026). No media loads: preload="none".
import { afterEach, expect, it } from 'vitest';
import { DEMO, mountLayer, unmountLayers } from '../helpers/layer.ts';

afterEach(unmountLayers);

it('gives every layer its own player element, ids, media state and events', () => {
  const players = [mountLayer({ preload: 'none' }), mountLayer({ preload: 'none' }), mountLayer({ preload: 'none' })];
  for (const { layer } of players) layer.source(DEMO.seaTurtle, { sourceTypes: ['mp4'] });

  // Tooltips and popovers find their trigger by id: a duplicate id breaks them on the next player
  const ids = [...document.querySelectorAll('[id]')].map(({ id }) => id);
  expect(new Set(ids).size).toBe(ids.length);
  expect(new Set(players.map(({ layer }) => layer.videojs)).size).toBe(3);

  const [first, second, third] = players;
  second?.layer.setMuted(false);
  second?.layer.setVolume(0.7);
  first?.media.dispatchEvent(new Event('playing'));

  expect(players.map(({ layer }) => [layer.state.muted, layer.state.volume])).toEqual([[true, 0.4], [false, 0.7], [true, 0.4]]);
  expect([first?.count('start'), second?.count('start'), third?.count('start')]).toEqual([1, 0, 0]);
});

it('keeps the other layers when one is disposed', () => {
  const [first, second] = [mountLayer({ preload: 'none' }), mountLayer({ preload: 'none' })];
  first?.layer.dispose();
  second?.media.dispatchEvent(new Event('play'));

  expect(first?.layer.videojs.isConnected).toBe(false);
  expect(second?.layer.videojs.isConnected).toBe(true);
  expect(second?.count('play')).toBe(1);
});
