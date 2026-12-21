// The lazy poster (`esm/poster.js`) and the layer show the same URL (SC-012): `posterOf` does not
// import `buildSource`, so this checks both against each other.
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { normalizeOptions, type RawOptions } from '../../../src/core/options/normalize.js';
import type { SourceOptions } from '../../../src/core/options/types.js';
import { buildSource } from '../../../src/core/source/build-source.js';
import { builtInProfile } from '../../../src/core/video-service.js';
import { measureDisplay, posterOf } from '../../../src/shell/poster-url.js';

const env = { ios: false };
const player = normalizeOptions([{ cloudName: 'demo' }], env);
// As `startPlayer` merges a saved configuration: under the local options
const withSaved = (saved: { playerOptions?: RawOptions; sourceOptions?: RawOptions }, local: RawOptions) =>
  normalizeOptions([saved.playerOptions, saved.sourceOptions, local], env);

const rootOf = (clientWidth: number) => ({ clientWidth }) as HTMLElement;

/** The lazy poster and the layer's poster of one source, for a player `width` CSS pixels wide. */
function posters(publicId: string, own: SourceOptions | undefined, options = player, width = 640) {
  const root = rootOf(width);
  return { lazy: posterOf(root, publicId, own, options), layer: buildSource({ ...own, publicId }, options, measureDisplay(root)).poster?.url ?? '' };
}

beforeAll(() => {
  vi.stubGlobal('devicePixelRatio', 1.5);
  vi.stubGlobal('matchMedia', () => ({ matches: false }));
});
afterAll(() => vi.unstubAllGlobals());

describe('lazy poster = layer poster', () => {
  it.each<[string, string, SourceOptions | undefined]>([
    ['a public ID only', 'sea_turtle', undefined],
    ['a public ID with an extension', 'sea_turtle.mp4', undefined],
    ['a transformation', 'sea_turtle', { transformation: { effect: 'sepia', width: 400, video_codec: 'h264' } }],
    ['a chained transformation', 'sea_turtle', { transformation: [{ effect: 'sepia' }, { fetch_format: 'auto' }] }],
    ['poster options', 'sea_turtle', { posterOptions: { transformation: { startOffset: 2, width: 300 } } }],
    ['a poster image', 'sea_turtle', { posterOptions: { publicId: 'sample', transformation: { effect: 'blur' } } }],
    ['a poster URL', 'sea_turtle', { poster: 'https://cdn.example.com/p.jpg' }],
    ['no poster', 'sea_turtle', { poster: false }],
    ['a raw URL source', 'https://example.com/a.mp4', undefined],
    ['a raw URL source with a poster image', 'https://example.com/a.mp4', { posterOptions: { publicId: 'sample' } }],
    ['audio', 'song.mp3', { sourceTypes: ['audio'] }],
    ['a live stream', 'stream', { type: 'live' }],
    ['a private asset', 'sea_turtle', { type: 'private' }],
    ['a source-level cloud', 'sea_turtle', { cloudName: 'other', cname: 'media.example.com', secureDistribution: 'media.example.com' }],
    ['crop and aspect ratio', 'sea_turtle', { cropMode: 'pad', cropPadColor: 'black', aspectRatio: '1:1' }],
    ['breakpoints', 'sea_turtle', { breakpoints: true, maxDpr: 1 }],
    ['query parameters', 'sea_turtle', { queryParams: { a: 1 } }],
    ['a v4 option name', 'sample', { resource_type: 'image' } as SourceOptions],
  ])('%s', (_name, publicId, own) => {
    const { lazy, layer } = posters(publicId, own);
    expect(lazy).toBe(layer);
  });

  it('with the player options: transformation, usage report off, poster options', () => {
    const options = normalizeOptions([{ cloudName: 'demo', allowUsageReport: false, transformation: { effect: 'grayscale' }, posterOptions: { transformation: { width: 500 } } }], env);
    const { lazy, layer } = posters('sea_turtle', { transformation: { width: 800 } }, options);
    expect(lazy).toBe(layer);
    expect(lazy).not.toContain('_s=vp');
  });

  it('with no measured width', () => {
    const { lazy, layer } = posters('sea_turtle', undefined, player, 0);
    expect(lazy).toBe(layer);
    expect(lazy).not.toContain('tx=');
  });

  it('with a built-in profile (cld-live-streaming: no poster)', () => {
    const options = withSaved(builtInProfile('cld-live-streaming') ?? {}, { cloudName: 'demo', publicId: 'stream' });
    expect(posters('stream', undefined, options)).toEqual({ lazy: '', layer: '' });
  });

  it('with a saved profile that sets the poster', () => {
    const saved = { playerOptions: { posterOptions: { transformation: { effect: 'sepia' } } }, sourceOptions: { transformation: { width: 600 } } };
    const { lazy, layer } = posters('sea_turtle', undefined, withSaved(saved, { cloudName: 'demo' }));
    expect(lazy).toBe(layer);
    expect(lazy).toContain('e_sepia');
  });
});
