import { describe, expect, it } from 'vitest';
import { normalizeOptions } from '../../../src/core/options/normalize.js';
import { buildSource } from '../../../src/core/source/build-source.js';
import { textTrackSpecs } from '../../../src/core/tracks/text-tracks.js';
import type { AssetTarget } from '../../../src/core/video-service.js';

const asset: AssetTarget = { cloud: { cloudName: 'demo', secure: true }, publicId: 'sea_turtle', type: 'upload', resourceType: 'video' };
const SERVICE = 'https://res.cloudinary.com/demo/_applet_/video_service/transcription/upload';

describe('textTrackSpecs (data-model §6, FR-017)', () => {
  it('lists captions and subtitles in key order, with the v4 labels and the file type from the URL path', () => {
    const specs = textTrackSpecs({
      subtitles: [
        { label: 'Français', language: 'fr', url: 'https://example.com/fr.srt?token=1' },
        { language: 'de', url: 'https://example.com/de.VTT#t=1' },
      ],
      captions: { default: true },
    }, asset, {});

    expect(specs.map(({ kind, label, language, default: on, origin, url }) => ({ kind, label, language, on, origin, url }))).toEqual([
      { kind: 'subtitles', label: 'Français', language: 'fr', on: false, origin: 'srt', url: 'https://example.com/fr.srt?token=1' },
      { kind: 'subtitles', label: 'Subtitles', language: 'de', on: false, origin: 'vtt', url: 'https://example.com/de.VTT#t=1' },
      { kind: 'captions', label: 'Captions', language: '', on: true, origin: 'transcript', url: `${SERVICE}/c2VhX3R1cnRsZQ==.transcript` },
    ]);
  });

  it('gives a transcript its language and the query parameters, and the track values over `options`', () => {
    const [spec] = textTrackSpecs({
      options: { maxWords: 3, wordHighlight: true, timeOffset: 1, theme: 'player-colors' },
      subtitles: [{ language: 'es', maxWords: 5 }],
    }, asset, { _s: 'vp' });

    expect(spec?.url).toBe(`${SERVICE}/es/c2VhX3R1cnRsZQ==.transcript?_s=vp`);
    expect(spec?.transcript).toEqual({ maxWords: 5, wordHighlight: true, timeOffset: 1 });
  });

  it('takes one track or a list under each key, as v4', () => {
    const specs = textTrackSpecs({ captions: [{ url: 'a.vtt' }, { url: 'b.vtt' }] as never, subtitles: { url: 'c.vtt' } as never }, asset, {});

    expect(specs.map((spec) => spec.url)).toEqual(['a.vtt', 'b.vtt', 'c.vtt']);
  });

  it('skips files of another type, other keys, and a transcript without an asset', () => {
    const textTracks = { captions: {}, subtitles: [{ url: 'https://example.com/captions?id=1' }, { url: 'x.json' }], chapters: { url: 'c.vtt' } } as never;

    expect(textTrackSpecs(textTracks, asset, {})).toHaveLength(1);
    expect(textTrackSpecs(textTracks, undefined, {})).toEqual([]);
    expect(textTrackSpecs(undefined, asset, {})).toEqual([]);
  });
});

describe('buildSource: text tracks', () => {
  const player = normalizeOptions([{ cloudName: 'demo', textTracks: { options: { theme: '3d' }, captions: { label: 'Player' } } }]);

  it('takes the tracks and their style from the source, else from the player', () => {
    const own = buildSource({ publicId: 'a', textTracks: { options: { gravity: 'top' }, subtitles: [{ url: 'x.vtt' }] } }, player);
    const inherited = buildSource({ publicId: 'b' }, player);

    expect(own.textTracks.map((spec) => spec.url)).toEqual(['x.vtt']);
    expect(own.textTrackOptions).toEqual({ gravity: 'top' });
    expect(inherited.textTracks.map((spec) => spec.label)).toEqual(['Player']);
    expect(inherited.textTrackOptions).toEqual({ theme: '3d' });
  });

  it('gives a raw URL its files but no transcript', () => {
    const source = buildSource({ publicId: 'https://example.com/v.mp4', textTracks: { captions: {}, subtitles: [{ url: 'x.vtt' }] } }, player);

    expect(source.textTracks.map((spec) => spec.origin)).toEqual(['vtt']);
  });

  it('shares no style object with the options', () => {
    const style = { color: 'red' };
    const source = buildSource({ publicId: 'a', textTracks: { options: { style } } }, player);
    style.color = 'blue';

    expect(source.textTrackOptions.style).toEqual({ color: 'red' });
  });
});
