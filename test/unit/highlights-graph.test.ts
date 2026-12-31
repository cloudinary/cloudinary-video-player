import { describe, expect, it } from 'vitest';
import { highlightsData, highlightsPath } from '../../src/core/highlights-graph.js';
import { normalizeOptions } from '../../src/core/options/normalize.js';
import { buildSource, highlightsGraphUrl } from '../../src/core/source/build-source.js';

describe('highlightsGraphUrl (v4 `_initHighlightsGraph`)', () => {
  const player = normalizeOptions([{ cloudName: 'demo' }]);

  it('asks the video service for the graph of the asset, with the query parameters', () => {
    expect(highlightsGraphUrl(buildSource({ publicId: 'sea_turtle' }, player)))
      .toBe('https://res.cloudinary.com/demo/video/upload/e_preview,fl_getinfo/sea_turtle?_s=vp');
  });

  it('keeps only the trim of the transformation', () => {
    const source = buildSource({ publicId: 'a', transformation: { width: 300, start_offset: 2, end_offset: 9, effect: 'blur' } }, player);

    expect(highlightsGraphUrl(source)).toBe('https://res.cloudinary.com/demo/video/upload/e_preview,eo_9,fl_getinfo,so_2/a?_s=vp');
  });

  it('has none for audio or a raw URL', () => {
    expect(highlightsGraphUrl(buildSource({ publicId: 'a', sourceTypes: ['audio'] }, player))).toBeNull();
    expect(highlightsGraphUrl(buildSource({ publicId: 'https://example.com/a.mp4' }, player))).toBeNull();
  });
});

describe('highlightsData', () => {
  it('takes the `data` of the answer when it has two numbers or more', () => {
    expect(highlightsData({ units: 'seconds', data: [0.5, 1, 0] })).toEqual([0.5, 1, 0]);
    for (const answer of [null, {}, { data: [1] }, { data: [1, '2'] }, { data: [1, Number.NaN] }, { data: 'x' }]) expect(highlightsData(answer)).toBeNull();
  });
});

describe('highlightsPath', () => {
  it('draws the v4 curve through the midpoints, filled down to the bottom', () => {
    expect(highlightsPath([0, 1, 0.5], 600, 20)).toBe('M 0,20 Q 0,20 150,10 Q 300,0 450,5 Q 600,10 600,10 L 600,20 L 0,20 Z');
  });
});
