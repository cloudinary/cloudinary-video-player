import type { Preset } from './types.ts';

export const streaming: Preset[] = [
  {
    id: 'adaptive-streaming',
    title: 'Adaptive streaming',
    feature: 'Streaming',
    // HLS through hls.js and MPEG-DASH through dash.js; the settings menu lists the renditions
    players: [
      { options: { cloudName: 'demo', sourceTypes: ['hls'] }, source: 'sea_turtle' },
      { options: { cloudName: 'demo', sourceTypes: ['dash'] }, source: 'sea_turtle' },
      // The ABR strategy: start fast at a low quality
      { options: { cloudName: 'demo', sourceTypes: ['hls'], adaptiveStreaming: { strategy: 'fastStart' } }, source: 'sea_turtle' },
    ],
  },
];
