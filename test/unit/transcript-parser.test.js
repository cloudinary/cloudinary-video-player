import { describe, it, expect } from 'vitest';
import { transcriptParser } from '../../src/plugins/text-tracks-manager/parsers/transcriptParser.js';

describe('transcriptParser', () => {
  it('applies timeOffset when wordHighlight is false', async () => {
    const data = [
      {
        words: [
          { word: 'Hello', start_time: 1.0, end_time: 1.5 },
          { word: 'world', start_time: 1.5, end_time: 2.0 },
        ],
      },
    ];

    const captions = await transcriptParser(JSON.stringify(data), {
      wordHighlight: false,
      timeOffset: 0.5,
    });

    expect(captions).toEqual([
      { startTime: 1.5, endTime: 2.5, text: 'Hello world' },
    ]);
  });

  it('fills word gaps in subsequent chunks when wordHighlight is true and maxWords is set', async () => {
    const data = [
      {
        words: [
          { word: 'one', start_time: 0.0, end_time: 1.0 },
          { word: 'two', start_time: 1.0, end_time: 2.0 },
          { word: 'three', start_time: 2.0, end_time: 3.0 },
          { word: 'four', start_time: 3.5, end_time: 4.5 },
        ],
      },
    ];

    const captions = await transcriptParser(JSON.stringify(data), {
      wordHighlight: true,
      maxWords: 2,
      timeOffset: 0,
    });

    expect(captions).toEqual([
      { startTime: 0.0, endTime: 1.0, text: '<b>one</b> two' },
      { startTime: 1.0, endTime: 2.0, text: 'one <b>two</b>' },
      { startTime: 2.0, endTime: 3.0, text: '<b>three</b> four' },
      { startTime: 3.0, endTime: 3.5, text: 'three four' },
      { startTime: 3.5, endTime: 4.5, text: 'three <b>four</b>' },
    ]);
  });

  it('applies timeOffset to highlighted words and gap captions across chunks', async () => {
    const data = [
      {
        words: [
          { word: 'one', start_time: 0.0, end_time: 1.0 },
          { word: 'two', start_time: 1.0, end_time: 2.0 },
          { word: 'three', start_time: 2.0, end_time: 3.0 },
          { word: 'four', start_time: 3.5, end_time: 4.5 },
        ],
      },
    ];

    const captions = await transcriptParser(JSON.stringify(data), {
      wordHighlight: true,
      maxWords: 2,
      timeOffset: 1.0,
    });

    expect(captions).toEqual([
      { startTime: 1.0, endTime: 2.0, text: '<b>one</b> two' },
      { startTime: 2.0, endTime: 3.0, text: 'one <b>two</b>' },
      { startTime: 3.0, endTime: 4.0, text: '<b>three</b> four' },
      { startTime: 4.0, endTime: 4.5, text: 'three four' },
      { startTime: 4.5, endTime: 5.5, text: 'three <b>four</b>' },
    ]);
  });

  it('handles empty transcript and segments without words with default timeOffset', async () => {
    expect(await transcriptParser(JSON.stringify([]), { timeOffset: 0 })).toEqual([]);

    const data = [
      { start_time: 1.0, end_time: 2.5, transcript: 'Plain segment' },
    ];
    const captions = await transcriptParser(JSON.stringify(data), {
      wordHighlight: false,
      timeOffset: 0.5,
    });
    expect(captions).toEqual([
      { startTime: 1.5, endTime: 3.0, text: 'Plain segment' },
    ]);
  });
});
