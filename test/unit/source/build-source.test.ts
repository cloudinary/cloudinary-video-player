import { describe, expect, it } from 'vitest';
import { normalizeOptions } from '../../../src/core/options/normalize.js';
import type { SourceOptions } from '../../../src/core/options/types.js';
import { buildSource, thumbnailSpriteUrl } from '../../../src/core/source/build-source.js';

const player = normalizeOptions([{ cloudName: 'demo', transformation: { width: 600 } }]);

describe('buildSource: source isolation (US2-2, FR-009)', () => {
  it('keeps the cloud settings of one source out of the player and of the next source', () => {
    const first = buildSource({ publicId: 'a', cloudinaryConfig: { cloud_name: 'other', private_cdn: true } }, player);
    const second = buildSource({ publicId: 'b' }, player);

    expect(first.renditions[0]?.url).toBe('https://other-res.cloudinary.com/video/upload/w_600/f_auto:video/a?_s=vp');
    expect(second.renditions[0]?.url).toBe('https://res.cloudinary.com/demo/video/upload/w_600/f_auto:video/b?_s=vp');
    expect(player.cloud).toEqual({ secure: true, cloudName: 'demo' });
  });

  it('never carries a transformation over to the next source', () => {
    buildSource({ publicId: 'a', transformation: { effect: 'sepia' } }, player);
    const next = buildSource({ publicId: 'b' }, player);

    expect(next.transformation).toEqual({ width: 600 });
  });

  it('gives the same result for the same input, and does not change the input', () => {
    const options: SourceOptions = { publicId: 'a', transformation: [{ width: 300 }], queryParams: { token: 'x' } };
    const snapshot = structuredClone(options);

    expect(buildSource(options, player)).toEqual(buildSource(options, player));
    expect(options).toEqual(snapshot);
  });

  it('returns a frozen source', () => {
    const source = buildSource({ publicId: 'a', sourceTypes: ['hls', 'mp4'] }, player);

    expect(Object.isFrozen(source)).toBe(true);
    expect(Object.isFrozen(source.renditions)).toBe(true);
    expect(Object.isFrozen(source.renditions[0])).toBe(true);
    expect(Object.isFrozen(source.poster)).toBe(true);
  });

  it('accepts the v4 snake_case names in source options', () => {
    const source = buildSource({ publicId: 'a', resource_type: 'image' } as SourceOptions, player);

    expect(source.resourceType).toBe('image');
  });
});

describe('thumbnailSpriteUrl', () => {
  const minimal = normalizeOptions([{ cloudName: 'demo' }]);

  it('has none for a raw URL, a live stream or audio', () => {
    expect(thumbnailSpriteUrl(buildSource({ publicId: 'https://example.com/a.mp4' }, minimal))).toBeNull();
    expect(thumbnailSpriteUrl(buildSource({ publicId: 'a', type: 'live' }, minimal))).toBeNull();
    expect(thumbnailSpriteUrl(buildSource({ publicId: 'a', sourceTypes: ['audio'] }, minimal))).toBeNull();
  });

  it('drops the video keys inside a step that holds a chain', () => {
    const source = buildSource({ publicId: 'a', transformation: { width: 300, transformation: [{ streaming_profile: 'hd' }, { effect: 'sepia' }] } }, minimal);

    expect(thumbnailSpriteUrl(source)).toBe('https://res.cloudinary.com/demo/video/upload/e_sepia/w_300/fl_sprite/a.vtt?_s=vp');
  });

  it('drops the formats from a chained transformation', () => {
    const source = buildSource({ publicId: 'a', transformation: [{ width: 300 }, { fetch_format: 'auto' }] }, minimal);

    expect(thumbnailSpriteUrl(source)).toBe('https://res.cloudinary.com/demo/video/upload/w_300/fl_sprite/a.vtt?_s=vp');
  });
});

describe('buildSource: `null` options (v4: not set)', () => {
  const player = normalizeOptions([{ cloudName: 'demo' }]);

  it('gives the source without them, poster and all', () => {
    const nulls = { poster: null, transformation: null, info: null, sourceTypes: null } as unknown as SourceOptions;
    expect(buildSource({ publicId: 'a', ...nulls }, player)).toEqual(buildSource({ publicId: 'a' }, player));
  });
});

describe('buildSource: title bar text (v4 `info()`)', () => {
  it('takes a string title and description over `info`', () => {
    const source = buildSource({ publicId: 'a', title: 'T', description: 'D', info: { title: 'IT', subtitle: 'IS' } }, player);

    expect(source.info).toEqual({ title: 'T', subtitle: 'D', description: 'D' });
    expect(source.infoFromMetadata).toEqual({ title: false, description: false });
  });

  it('falls back to `info.title` and `info.subtitle`, never `info.description` (v4)', () => {
    const source = buildSource({ publicId: 'a', info: { title: 'IT', subtitle: 'IS', description: 'ID' } }, player);

    expect(source.info).toEqual({ title: 'IT', subtitle: 'IS', description: 'IS' });
  });

  it('reads `true` from the asset metadata and shows nothing until then', () => {
    const source = buildSource({ publicId: 'a', title: true, description: true, info: { title: 'IT', subtitle: 'IS' } }, player);

    expect(source.info).toEqual({ title: '', subtitle: '', description: '' });
    expect(source.infoFromMetadata).toEqual({ title: true, description: true });
  });

  it('never reads the metadata of a raw URL', () => {
    const source = buildSource({ publicId: 'https://example.com/a.mp4', title: true, description: true }, player);

    expect(source.infoFromMetadata).toEqual({ title: false, description: false });
  });

  it('takes the player title when the source has none', () => {
    const withTitle = normalizeOptions([{ cloudName: 'demo', title: 'P' }]);

    expect(buildSource({ publicId: 'a' }, withTitle).info.title).toBe('P');
    expect(buildSource({ publicId: 'a', title: 'S' }, withTitle).info.title).toBe('S');
  });
});

describe('buildSource: player-level queryParams (audit D, v4 never read it)', () => {
  it('[qa:VIDEO-21579/player-query-params risk:medium] reach the media URL, and a source value wins', () => {
    const withQuery = normalizeOptions([{ cloudName: 'demo', allowUsageReport: false, queryParams: { token: 'p', a: '1' } }]);

    expect(buildSource({ publicId: 'a' }, withQuery).renditions[0]?.url).toBe('https://res.cloudinary.com/demo/video/upload/f_auto:video/a?token=p&a=1');
    expect(buildSource({ publicId: 'a', queryParams: { token: 's' } }, withQuery).renditions[0]?.url).toContain('token=s');
  });
});
