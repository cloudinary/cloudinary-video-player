// The playlist methods of the player (T099, FR-021, US6-2) with a fake layer: the handle at once, the queue before
// ready and while a list by tag loads, the v4 event order, and the end of a playlist.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { PlaylistItemChange } from '../../../src/core/playlist/types.ts';
import { videoPlayer } from '../../../src/shell/factories.ts';
import type { VideoPlayer } from '../../../src/shell/video-player.ts';
import { addVideo, cleanPage, journal, layers, nextEvent, resetFakeModules, tagRequests, useFakeModules } from '../helpers/shell.ts';

useFakeModules();

beforeEach(resetFakeModules);
afterEach(() => {
  vi.restoreAllMocks();
  cleanPage();
});

/** A player whose playlist events go into the journal, between the layer calls. */
function create(): VideoPlayer {
  const player = videoPlayer(addVideo(), { cloudName: 'demo' });
  player.on('playlistitemchanged', ({ eventData }) => journal.push(['itemchanged', eventData.current.publicId, eventData.next?.publicId ?? null]));
  player.on('playlistcreated', () => journal.push(['created']));
  return player;
}

const calls = (): unknown[][] => journal.map(([name, ...args]) => [name, ...args.filter((arg) => arg === null || typeof arg !== 'object')]);

describe('playlist()', () => {
  it('gives the playlist at once, before ready; the moves apply at ready in call order', async () => {
    const player = create();
    expect(player.playlist()).toBeNull();
    expect(player.playlist(['a', { publicId: 'b', sourceTypes: ['hls'] }, 'c'])).toBe(player);
    const playlist = player.playlist();
    expect([playlist?.currentIndex(), playlist?.length(), playlist?.currentSource(), playlist?.player()]).toEqual([0, 3, { publicId: 'a' }, player]);
    expect(player.playNext()).toBe(player);
    expect([playlist?.currentIndex(), player.currentPublicId()]).toEqual([1, 'b']);
    expect(journal).toEqual([]);

    await nextEvent(player, 'ready');
    expect(calls()).toEqual([
      ['attachPlaylist'],
      ['source', 'a'],
      ['itemchanged', 'a', 'b'],
      ['created'],
      ['source', 'b'],
      ['play'],
      ['itemchanged', 'b', 'c'],
    ]);
    expect(layers[0]?.calls[0]?.[1]).toBe(playlist);
    expect(layers[0]?.calls[2]).toEqual(['source', 'b', { publicId: 'b', sourceTypes: ['hls'] }]);
  });

  it('gives the playlist object in `playlistitemchanged`', async () => {
    const player = create();
    const changed = nextEvent(player, 'playlistitemchanged');
    player.playlist(['a']);
    const { eventData } = await changed;
    const { playlist, ...items } = eventData satisfies PlaylistItemChange;
    expect(playlist).toBe(player.playlist());
    expect(items).toEqual({ current: { publicId: 'a' }, next: null });
  });

  it('ends on `source()`: the old handle does nothing, and `playNext()` of the player neither', async () => {
    const player = create();
    await nextEvent(player, 'ready');
    player.playlist(['a', 'b']);
    const playlist = player.playlist();
    player.source('x');
    expect([player.playlist(), playlist?.length()]).toEqual([null, 2]);
    journal.length = 0;
    playlist?.playNext();
    player.playNext().playPrevious();
    expect(journal).toEqual([]);
  });

  it('ends the old playlist on a new one; a call queued for the old one is dropped', async () => {
    const player = create();
    player.playlist(['a', 'b']);
    const first = player.playlist();
    player.playlist(['c']);
    first?.playNext();
    expect(first?.currentIndex()).toBe(0);
    await nextEvent(player, 'ready');
    expect(calls()).toEqual([['attachPlaylist'], ['source', 'c'], ['itemchanged', 'c', null], ['created']]);
  });

  it('ends on dispose', async () => {
    const player = create();
    player.playlist(['a', 'b']);
    const playlist = player.playlist();
    player.dispose();
    playlist?.playNext();
    expect([playlist?.currentIndex(), player.playlist()]).toEqual([0, null]);
  });
});

describe('playlistByTag()', () => {
  it('exists at once; moves while the list loads wait for it, and play the item they went to (US6-2)', async () => {
    const player = create();
    const options = { autoAdvance: true, sourceParams: { sourceTypes: ['mp4'] } };
    const created = player.playlistByTag('race', options);
    const playlist = player.playlist();
    expect([playlist?.currentIndex(), playlist?.length(), playlist?.autoAdvance()]).toEqual([-1, 0, 0]);
    player.playNext();
    await nextEvent(player, 'ready');
    await vi.waitFor(() => expect(tagRequests).toHaveLength(1));
    player.playNext();
    expect(calls()).toEqual([['attachPlaylist'], ['sourcesByTag', 'race']]);
    expect(layers[0]?.calls[1]).toEqual(['sourcesByTag', 'race', options]);

    tagRequests[0]?.resolve([{ publicId: 'a' }, { publicId: 'b' }, { publicId: 'c' }]);
    expect(await created).toBe(player);
    expect(calls().slice(2)).toEqual([['source', 'c'], ['play'], ['itemchanged', 'c', null], ['created']]);
  });

  it('rejects and ends the playlist when no list comes', async () => {
    const player = create();
    await nextEvent(player, 'ready');
    const created = player.playlistByTag('none');
    const playlist = player.playlist();
    await vi.waitFor(() => expect(tagRequests).toHaveLength(1));
    tagRequests[0]?.reject(new Error('no list'));
    await expect(created).rejects.toThrow('no list');
    playlist?.playNext();
    expect([player.playlist(), playlist?.currentIndex()]).toEqual([null, -1]);
  });

  it('drops a list that comes after the next playlist', async () => {
    const player = create();
    await nextEvent(player, 'ready');
    const created = player.playlistByTag('late');
    player.playlist(['x']);
    const current = player.playlist();
    await vi.waitFor(() => expect(tagRequests).toHaveLength(1));
    tagRequests[0]?.resolve([{ publicId: 'a' }]);
    expect(await created).toBe(player);
    expect(player.playlist()).toBe(current);
    expect(calls().filter(([name]) => name === 'source')).toEqual([['source', 'x']]);
  });
});

describe('sourcesByTag()', () => {
  it('gives the items of the layer, also when asked before ready', async () => {
    const player = create();
    const items = player.sourcesByTag('race', { sourceParams: { sourceTypes: ['hls'] } });
    await nextEvent(player, 'ready');
    await vi.waitFor(() => expect(tagRequests).toHaveLength(1));
    tagRequests[0]?.resolve([{ publicId: 'a' }]);
    expect(await items).toEqual([{ publicId: 'a' }]);
    expect(player.playlist()).toBeNull();
  });
});
