import type { Preset } from './types.ts';

export const streaming: Preset[] = [
  {
    id: 'adaptive-streaming',
    title: 'Adaptive streaming',
    feature: 'Streaming',
    description: 'HLS through hls.js and MPEG-DASH through dash.js; the settings menu lists the renditions.',
    players: [
      { label: 'HLS', options: { cloudName: 'demo', publicId: 'sea_turtle', sourceTypes: ['hls'] } },
      { label: 'DASH', options: { cloudName: 'demo', publicId: 'sea_turtle', sourceTypes: ['dash'] } },
      // The ABR strategy: start fast at a low quality
      {
        label: 'HLS with the fast-start strategy',
        options: { cloudName: 'demo', publicId: 'sea_turtle', sourceTypes: ['hls'], adaptiveStreaming: { strategy: 'fastStart' } },
      },
    ],
  },
];
