// The source switcher items of a source (T107, v4 `videoSources`).
import { describe, expect, it } from 'vitest';
import { normalizeOptions } from '../../../src/core/options/normalize.js';
import type { VideoSourceItem } from '../../../src/core/options/types.js';
import { buildSource } from '../../../src/core/source/build-source.js';
import { itemSource, videoSourceItems } from '../../../src/core/source/video-sources.js';

const ITEMS: VideoSourceItem[] = [
  { publicId: 'dog.mp4', label: 'Dog', transformation: { effect: 'sepia' } },
  { label: 'No public ID' },
  { publicId: '' },
  { publicId: 'sea_turtle' },
];

describe('videoSourceItems', () => {
  it('keeps the items that can load: with a public ID or a URL', () => {
    expect(videoSourceItems(ITEMS).map(({ publicId }) => publicId)).toEqual(['dog.mp4', 'sea_turtle']);
    expect(videoSourceItems(undefined)).toEqual([]);
  });
});

describe('itemSource', () => {
  it('loads the item with its own options without the label, and the list (v4)', () => {
    const [publicId, options] = itemSource(ITEMS[0] as VideoSourceItem, ITEMS);
    expect([publicId, options]).toEqual(['dog.mp4', { transformation: { effect: 'sepia' }, videoSources: ITEMS }]);
    expect(options.videoSources).not.toBe(ITEMS);
  });
});

describe('Source.features.videoSources', () => {
  const player = normalizeOptions([{ cloudName: 'demo' }]);

  it('lists the items, with the index of the source as it was asked for (also with an extension)', () => {
    const { items, current } = buildSource({ publicId: 'dog.mp4', videoSources: ITEMS }, player).features.videoSources;
    expect([items.map(({ publicId }) => publicId), current]).toEqual([['dog.mp4', 'sea_turtle'], 0]);
    expect(buildSource({ publicId: 'sea_turtle', videoSources: ITEMS }, player).features.videoSources.current).toBe(1);
    expect(buildSource({ publicId: 'dog', videoSources: ITEMS }, player).features.videoSources.current).toBe(-1);
  });

  it('takes the list of the player when the source has none, and copies the items', () => {
    const withList = normalizeOptions([{ cloudName: 'demo', videoSources: ITEMS }]);
    const { items } = buildSource({ publicId: 'sea_turtle' }, withList).features.videoSources;
    expect(items).toEqual([ITEMS[0], ITEMS[3]]);
    expect([Object.isFrozen(items[0]), Object.isFrozen(ITEMS[0]), items[0] === ITEMS[0]]).toEqual([true, false, false]);
    expect(buildSource({ publicId: 'sea_turtle' }, player).features.videoSources).toEqual({ items: [], current: -1 });
  });
});
