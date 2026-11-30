import type { Preset } from './types.ts';

export const captions: Preset[] = [
  {
    id: 'captions',
    title: 'Captions and subtitles',
    feature: 'Captions and seek bar',
    // A VTT file and an SRT file; then a Cloudinary transcript with the spoken word highlighted, in the yellow theme
    players: [
      {
        options: { cloudName: 'demo' },
        calls: [
          [
            'source',
            'outdoors',
            {
              textTracks: {
                captions: { label: 'English', language: 'en', default: true, url: 'https://res.cloudinary.com/demo/raw/upload/outdoors.vtt' },
                subtitles: [{ label: 'SRT sample', language: 'en', url: 'https://res.cloudinary.com/prod/raw/upload/video/examples/big_buck_bunny_trailer_720p.srt' }],
              },
            },
          ],
        ],
      },
      {
        options: { cloudName: 'prod' },
        calls: [
          [
            'source',
            'video/examples/cld-imagine_1080p',
            { textTracks: { options: { theme: 'yellow-outlined' }, captions: { label: 'English (transcript)', default: true, wordHighlight: true } } },
          ],
        ],
      },
    ],
  },
  {
    id: 'chapters',
    title: 'Chapters',
    feature: 'Captions and seek bar',
    // Chapters as an object (seconds: title): segments on the time slider, the current chapter, and the menu
    players: [
      {
        options: { cloudName: 'demo', chaptersButton: true },
        calls: [['source', 'elephants', { chapters: { 0: 'The herd', 15: 'At the water', 35: 'Moving on' } }]],
      },
    ],
  },
  {
    id: 'seek-thumbnails',
    title: 'Seek thumbnails',
    feature: 'Captions and seek bar',
    // On by default: the time slider preview shows the frame at the pointer
    players: [{ options: { cloudName: 'demo', seekThumbnails: true }, source: 'elephants' }],
  },
  {
    id: 'ai-highlights-graph',
    title: 'AI highlights graph',
    feature: 'Captions and seek bar',
    // The graph shows behind the time slider while it has the pointer or the focus
    players: [{ options: { cloudName: 'demo', aiHighlightsGraph: true }, source: 'elephants' }],
  },
];
