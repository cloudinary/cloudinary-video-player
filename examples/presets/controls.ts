import type { Preset } from './types.ts';

export const controls: Preset[] = [
  {
    id: 'title',
    title: 'Title and description',
    feature: 'Controls',
    description: 'One player per skin: the title from the options, then from info.',
    players: [
      {
        label: 'Title and description options',
        options: { cloudName: 'demo', publicId: 'sea_turtle', title: 'Sea turtle', description: 'A sea turtle swims over a reef' },
      },
      {
        label: 'Title from the source info',
        options: { cloudName: 'demo', publicId: 'dog', skin: 'light', info: { title: 'Dog', subtitle: 'From the info option' } },
      },
    ],
  },
  {
    id: 'speed-and-big-play',
    title: 'Speed button and big play button until the start',
    feature: 'Controls',
    players: [{ options: { cloudName: 'demo', publicId: 'sea_turtle', bigPlayButton: 'init', playbackRates: [0.5, 1, 1.5, 2] } }],
  },
  {
    id: 'no-control-bar',
    title: 'No control bar, only the play and pause button',
    feature: 'Controls',
    description: 'One player per skin: the center button also pauses. Muted autoplay has no visible sound button: press m.',
    players: (['dark', 'light'] as const).map((skin) => ({
      label: skin === 'dark' ? 'Dark skin' : 'Light skin',
      options: { cloudName: 'demo', publicId: 'sea_turtle', skin, controlBar: false },
    })),
  },
  {
    id: 'all-controls',
    title: 'Every control, with the v4 icons',
    feature: 'Controls',
    description: 'One player per skin: jump, picture-in-picture, speed, and the quality menu (HLS).',
    players: (['dark', 'light'] as const).map((skin) => ({
      label: skin === 'dark' ? 'Dark skin' : 'Light skin',
      options: {
        cloudName: 'demo',
        publicId: 'sea_turtle',
        skin,
        sourceTypes: ['hls'],
        showJumpControls: true,
        pictureInPictureToggle: true,
        playbackRates: [0.5, 1, 1.5, 2],
      },
    })),
  },
];
