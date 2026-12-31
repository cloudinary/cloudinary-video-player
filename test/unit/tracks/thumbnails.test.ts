import { describe, expect, it } from 'vitest';
import { thumbnailsVtt } from '../../../src/core/tracks/thumbnails.js';

const URL_ = 'https://res.cloudinary.com/demo/video/upload/fl_sprite/sea_turtle.vtt?_s=vp';

describe('thumbnailsVtt', () => {
  it('makes the image of each cue absolute against the file, and keeps the rest', () => {
    const vtt = 'WEBVTT\r\n\r\n1\r\n00:00:00.000 --> 00:00:03.903\r\nsea_turtle.jpg#xywh=0,0,160,90\r\n\r\n00:00:03.903 --> 00:00:06.406 align:start\r\n../a/b.jpg#xywh=160,0,160,90\r\n';

    expect(thumbnailsVtt(vtt, URL_)).toBe([
      'WEBVTT',
      '',
      '1',
      '00:00:00.000 --> 00:00:03.903',
      'https://res.cloudinary.com/demo/video/upload/fl_sprite/sea_turtle.jpg#xywh=0,0,160,90',
      '',
      '00:00:03.903 --> 00:00:06.406 align:start',
      'https://res.cloudinary.com/demo/video/upload/a/b.jpg#xywh=160,0,160,90',
      '',
    ].join('\n'));
  });

  it('keeps an absolute image URL', () => {
    const vtt = 'WEBVTT\n\n00:00.000 --> 00:01.000\nhttps://cdn.example.com/s.jpg#xywh=0,0,1,1\n';

    expect(thumbnailsVtt(vtt, URL_)).toBe(vtt);
  });
});
