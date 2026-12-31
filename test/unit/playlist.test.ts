// The playlist object of the shell and the lists by tag (T099, FR-021, public-api.md §4).
import { describe, expect, it, vi } from 'vitest';
import { itemsFromList, listUrl } from '../../src/core/playlist/by-tag.ts';
import type { PlaylistItem, PlaylistItemChange } from '../../src/core/playlist/types.ts';
import { showsUpcoming } from '../../src/core/playlist/upcoming.ts';
import { PlaylistController } from '../../src/shell/playlist.ts';

const ITEMS: PlaylistItem[] = [{ publicId: 'a' }, { publicId: 'b' }, { publicId: 'c' }];
const OWNER = { name: 'player' };

/** A playlist that records what it asks the player to do: `['load', id, play]` and `['created']`. */
function create(options = {}) {
  const calls: unknown[][] = [];
  const changes: PlaylistItemChange[] = [];
  const playlist = new PlaylistController(
    {
      player: OWNER,
      load: (item, play, change) => {
        calls.push(['load', item.publicId, play]);
        changes.push(change);
      },
      created: () => calls.push(['created']),
    },
    options,
  );
  return { playlist, calls, changes };
}

describe('PlaylistController', () => {
  it('loads the first item without playing it, then tells it was created (v4 order)', () => {
    const { playlist, calls, changes } = create();
    playlist.ready(ITEMS);
    expect(calls).toEqual([['load', 'a', false], ['created']]);
    expect(changes).toEqual([{ playlist, current: ITEMS[0], next: ITEMS[1] }]);
    expect([playlist.currentIndex(), playlist.currentSource(), playlist.length(), playlist.list(), playlist.player()]).toEqual([0, ITEMS[0], 3, ITEMS, OWNER]);
  });

  it('plays an item on every move, and does nothing for a move that is not possible', () => {
    const { playlist, calls } = create();
    playlist.ready(ITEMS);
    calls.length = 0;
    playlist.playPrevious();
    playlist.playNext();
    playlist.playLast();
    playlist.playNext();
    playlist.playAtIndex(7);
    playlist.playFirst();
    playlist.playAtIndex(2);
    expect(calls).toEqual([['load', 'b', true], ['load', 'c', true], ['load', 'a', true], ['load', 'c', true]]);
  });

  it('returns the item it goes to, or `null` when it does not move (v4)', () => {
    const { playlist } = create();
    expect(playlist.playNext()).toBeNull();
    playlist.ready(ITEMS);
    expect([playlist.playNext(), playlist.playLast(), playlist.playPrevious(), playlist.playFirst(), playlist.playAtIndex(2)]).toEqual(['c', 'c', 'b', 'a', 'c'].map((publicId) => ({ publicId })));
    expect([playlist.playNext(), playlist.playAtIndex(3)]).toEqual([null, null]);
    playlist.end();
    expect(playlist.playFirst()).toBeNull();
  });

  it('goes back to the first item after the last with `repeat`, and has no next item at the end without it', () => {
    const { playlist, calls, changes } = create();
    playlist.ready(ITEMS);
    expect(playlist.upcoming()).toBe(ITEMS[1]);
    playlist.playLast();
    expect([changes.at(-1)?.next, playlist.upcoming()]).toEqual([null, null]);
    playlist.setRepeat(true);
    expect(playlist.upcoming()).toBe(ITEMS[0]);
    playlist.playNext();
    expect([playlist.repeat(), calls.at(-1)]).toEqual([true, ['load', 'a', true]]);
  });

  it('queues the moves until the items come (US6-2), and plays the item they went to', () => {
    const { playlist, calls } = create();
    playlist.playNext();
    playlist.playNext();
    playlist.playLast();
    expect([calls, playlist.currentIndex(), playlist.currentSource()]).toEqual([[], -1, null]);
    playlist.ready(ITEMS);
    expect(calls).toEqual([['load', 'c', true], ['created']]);
  });

  it('creates an empty playlist with nothing to load', () => {
    const { playlist, calls } = create();
    playlist.ready([]);
    playlist.playNext();
    expect(calls).toEqual([['created']]);
  });

  it('keeps the options, `true` as the v4 defaults', () => {
    const { playlist } = create({ autoAdvance: true, presentUpcoming: true });
    expect([playlist.repeat(), playlist.autoAdvance(), playlist.presentUpcoming()]).toEqual([false, 0, 10]);
    playlist.setAutoAdvance(3);
    playlist.setPresentUpcoming(false);
    expect([playlist.autoAdvance(), playlist.presentUpcoming()]).toEqual([3, false]);
  });

  it('calls the change listeners on every item change and `setRepeat()`, until it ends; then does nothing', () => {
    const { playlist, calls } = create();
    const listener = vi.fn();
    playlist.onChange(listener);
    playlist.ready(ITEMS);
    playlist.playNext();
    playlist.setRepeat(true);
    expect(listener).toHaveBeenCalledTimes(3);
    playlist.end();
    calls.length = 0;
    playlist.playNext();
    playlist.ready(ITEMS);
    playlist.setRepeat(false);
    expect([playlist.signal.aborted, playlist.currentIndex(), calls, listener.mock.calls.length]).toEqual([true, 1, [], 3]);
  });
});

describe('showsUpcoming', () => {
  const at = (currentTime: number, duration = 10, ended = false) => ({ currentTime, duration, ended });

  it('holds from `delay` seconds before the end until 1.5 seconds before it (v4)', () => {
    expect([6.9, 7, 8.4, 8.5].map((time) => showsUpcoming(at(time), 3, false))).toEqual([false, true, true, false]);
  });

  it('never holds while the video loops, at the end, or without a known duration', () => {
    expect([showsUpcoming(at(8), 3, true), showsUpcoming(at(10, 10, true), 30, false), showsUpcoming(at(8, NaN), 3, false), showsUpcoming(at(8, Infinity), 3, false)])
      .toEqual([false, false, false, false]);
  });
});

describe('lists by tag', () => {
  it('builds the v4 list URL', () => {
    expect(listUrl('video_race', { cloudName: 'demo', secure: true })).toBe('https://res.cloudinary.com/demo/video/list/video_race.json');
    expect(listUrl('race', { cloudName: 'demo', secure: true, privateCdn: true })).toBe('https://demo-res.cloudinary.com/video/list/race.json');
  });

  // The shape of the `demo` cloud's `video_race` list
  const LIST = {
    resources: [
      { public_id: 'dirt_bike', version: 1, format: 'mp4', created_at: '2017-10-03T13:44:21Z', context: { custom: { title: 'Dirt Bike Race', sub_title: 'Wild' } } },
      { public_id: 'cover', version: 2, format: 'mp4', created_at: '2017-11-13T14:59:57Z' },
    ],
    updated_at: '2024-01-01T00:00:00Z',
  };

  it('makes an item per resource with its contextual metadata as `info`, keys in camelCase as v4', () => {
    expect(itemsFromList(LIST)).toEqual([
      { info: { title: 'Dirt Bike Race', subTitle: 'Wild' }, publicId: 'dirt_bike' },
      { info: {}, publicId: 'cover' },
    ]);
  });

  it('sorts the normalized resources and adds the source parameters, the public ID last', () => {
    const sorter = vi.fn((a: { createdAt?: Date }, b: { createdAt?: Date }) => Number(b.createdAt) - Number(a.createdAt));
    const items = itemsFromList(LIST, { sorter, sourceParams: (resource) => ({ publicId: 'ignored', title: resource.format }) });
    expect(items.map(({ publicId, title }) => [publicId, title])).toEqual([['cover', 'mp4'], ['dirt_bike', 'mp4']]);
    expect(sorter.mock.calls[0]?.[0].createdAt).toBeInstanceOf(Date);
    expect(itemsFromList(LIST, { sourceParams: { sourceTypes: ['hls'] } })[0]).toEqual({ info: { title: 'Dirt Bike Race', subTitle: 'Wild' }, sourceTypes: ['hls'], publicId: 'dirt_bike' });
  });

  it('gives no items for a list with no resources', () => {
    expect(itemsFromList({})).toEqual([]);
  });
});
