import { describe, expect, it } from 'vitest';
import { normalizeOptions } from '../../../src/core/options/normalize.js';
import { buildSource } from '../../../src/core/source/build-source.js';
import { chaptersSpec, chaptersVtt } from '../../../src/core/tracks/chapters.js';
import { parseVtt } from '../../../src/core/tracks/vtt.js';
import type { AssetTarget } from '../../../src/core/video-service.js';

const asset: AssetTarget = { cloud: { cloudName: 'demo', secure: true }, publicId: 'sea_turtle', type: 'upload', resourceType: 'video' };
const SERVICE = 'https://res.cloudinary.com/demo/_applet_/video_service/chapters/upload';

describe('chaptersSpec (data-model §7)', () => {
  it('gives `true` the auto-generated file of the asset, with the query parameters', () => {
    expect(chaptersSpec(true, asset, { _s: 'vp' })).toEqual({ url: `${SERVICE}/c2VhX3R1cnRsZQ==.vtt?_s=vp` });
  });

  it('takes a file from `{ url }` or a URL string', () => {
    expect(chaptersSpec({ url: 'https://example.com/c.vtt' }, asset, {})).toEqual({ url: 'https://example.com/c.vtt' });
    expect(chaptersSpec('https://example.com/c.vtt', undefined, {})).toEqual({ url: 'https://example.com/c.vtt' });
  });

  it('lists the object form in start order, without keys that are not times', () => {
    expect(chaptersSpec({ 8: 'The attack', 0: 'Opening credits', '3.5': 'A dangerous quest', x: 'No', '-1': 'No' }, asset, {}))
      .toEqual({ starts: [
        { start: 0, title: 'Opening credits' },
        { start: 3.5, title: 'A dangerous quest' },
        { start: 8, title: 'The attack' },
      ] });
  });

  it('gives no chapters for `false`, an empty value, or `true` on a raw URL', () => {
    for (const value of [undefined, false, '', {}, { x: 'No' }, { url: '' }]) expect(chaptersSpec(value, asset, {})).toBeNull();
    expect(chaptersSpec(true, undefined, {})).toBeNull();
  });
});

describe('chaptersVtt', () => {
  it('ends each chapter where the next one starts, and the last one open (Video.js ends it with the media)', () => {
    const cues = parseVtt(chaptersVtt([{ start: 0, title: 'One' }, { start: 2.5, title: 'Two' }]));

    expect(cues).toEqual([{ start: 0, end: 2.5, text: 'One' }, { start: 2.5, end: 99 * 3600, text: 'Two' }]);
  });

  it('keeps a title as it is, on one line and without `-->`', () => {
    const vtt = chaptersVtt([{ start: 0, title: ' Q&A <live>\n\npart --> two ' }]);

    expect(vtt).toBe('WEBVTT\n\n00:00:00.000 --> 99:00:00.000\nQ&A <live> part -> two\n');
  });

  it('drops a chapter that starts where the next one starts', () => {
    const cues = parseVtt(chaptersVtt([{ start: 1, title: 'Gone' }, { start: 1, title: 'Kept' }]));

    expect(cues.map((cue) => cue.text)).toEqual(['Kept']);
  });
});

describe('buildSource: chapters', () => {
  const player = normalizeOptions([{ cloudName: 'demo', chapters: { 0: 'Player' } }]);

  it('takes the chapters from the source, else from the player', () => {
    expect(buildSource({ publicId: 'a', chapters: { url: 'c.vtt' } }, player).chapters).toEqual({ url: 'c.vtt' });
    expect(buildSource({ publicId: 'b' }, player).chapters).toEqual({ starts: [{ start: 0, title: 'Player' }] });
    expect(buildSource({ publicId: 'c', chapters: false }, player).chapters).toBeNull();
  });

  it('gives a raw URL no auto-generated chapters', () => {
    expect(buildSource({ publicId: 'https://example.com/v.mp4', chapters: true }, player).chapters).toBeNull();
  });
});
