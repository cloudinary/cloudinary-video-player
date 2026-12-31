// The download URL of a source (T106, v4 share plugin).
import { describe, expect, it } from 'vitest';
import { normalizeOptions } from '../../../src/core/options/normalize.js';
import type { SourceOptions } from '../../../src/core/options/types.js';
import { buildSource } from '../../../src/core/source/build-source.js';
import { downloadUrl } from '../../../src/core/source/download.js';

const player = normalizeOptions([{ cloudName: 'demo', allowUsageReport: false }]);
const urlOf = (options: SourceOptions): string | null => downloadUrl(buildSource(options, player));

describe('downloadUrl', () => {
  it('saves an H.264 MP4 under the last part of the public ID (v4)', () => {
    expect(urlOf({ publicId: 'folder/dog', sourceTypes: ['mp4'] })).toBe('https://res.cloudinary.com/demo/video/upload/fl_streaming_attachment:dog,vc_h264/v1/folder/dog.mp4');
  });

  it("keeps the source's transformation without its format and codec keys, also in nested steps", () => {
    const transformation = { width: 500, video_codec: 'h265', streaming_profile: 'hd', format: 'webm', transformation: [{ effect: 'sepia', format: 'webm' }] };
    expect(urlOf({ publicId: 'dog', sourceTypes: ['mp4'], transformation })).toBe(
      'https://res.cloudinary.com/demo/video/upload/e_sepia/fl_streaming_attachment:dog,vc_h264,w_500/dog.mp4',
    );
    expect(urlOf({ publicId: 'dog', sourceTypes: ['mp4'], transformation: [{ width: 500 }, { effect: 'sepia' }] })).toBe(
      'https://res.cloudinary.com/demo/video/upload/w_500/e_sepia/fl_streaming_attachment:dog,vc_h264/dog.mp4',
    );
  });

  it('limits an HLS or DASH source to 1920 pixels, and saves audio as MP3 (v4)', () => {
    expect(urlOf({ publicId: 'dog', sourceTypes: ['hls'] })).toBe('https://res.cloudinary.com/demo/video/upload/c_limit,fl_streaming_attachment:dog,h_1920,vc_h264,w_1920/dog.mp4');
    expect(urlOf({ publicId: 'song', sourceTypes: ['audio'] })).toBe('https://res.cloudinary.com/demo/video/upload/fl_streaming_attachment:song/song.mp3');
  });

  it("keeps the source's delivery type and query parameters, and has no file for a raw URL or a live stream", () => {
    expect(urlOf({ publicId: 'dog', type: 'authenticated', queryParams: { __cld_token__: 't' } })).toBe(
      'https://res.cloudinary.com/demo/video/authenticated/fl_streaming_attachment:dog,vc_h264/dog.mp4?__cld_token__=t',
    );
    expect([urlOf({ publicId: 'https://example.com/a.mp4' }), urlOf({ publicId: 'stream', type: 'live' })]).toEqual([null, null]);
  });
});

describe('Source.features.download', () => {
  it('comes from the source, else the player (default off)', () => {
    const on = normalizeOptions([{ cloudName: 'demo', download: true }]);
    expect([buildSource({ publicId: 'a' }, player), buildSource({ publicId: 'a', download: true }, player), buildSource({ publicId: 'a' }, on), buildSource({ publicId: 'a', download: false }, on)]
      .map(({ features }) => features.download)).toEqual([false, true, true, false]);
  });
});
