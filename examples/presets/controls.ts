import type { Preset } from './types.ts';

export const controls: Preset[] = [
  {
    id: 'title',
    title: 'Title and description',
    feature: 'Controls',
    // One player per skin: the title from the options, then from `info` on the source
    players: [
      { options: { cloudName: 'demo', title: 'Sea turtle', description: 'A sea turtle swims over a reef' }, source: 'sea_turtle' },
      { options: { cloudName: 'demo', skin: 'light' }, calls: [['source', 'dog', { info: { title: 'Dog', subtitle: 'From the info option' } }]] },
    ],
  },
  {
    id: 'speed-and-big-play',
    title: 'Speed button and big play button until the start',
    feature: 'Controls',
    players: [{ options: { cloudName: 'demo', bigPlayButton: 'init', playbackRates: [0.5, 1, 1.5, 2] }, source: 'sea_turtle' }],
  },
  {
    id: 'all-controls',
    title: 'Every control, with the v4 icons',
    feature: 'Controls',
    // One player per skin: jump, picture-in-picture, speed, and the quality menu (HLS)
    players: (['dark', 'light'] as const).map((skin) => ({
      options: {
        cloudName: 'demo',
        skin,
        sourceTypes: ['hls'],
        showJumpControls: true,
        pictureInPictureToggle: true,
        playbackRates: [0.5, 1, 1.5, 2],
      },
      source: 'sea_turtle',
    })),
  },
];
