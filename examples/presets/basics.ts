import type { Preset } from './types.ts';

export const basics: Preset[] = [
  {
    id: 'minimal-v4',
    title: 'Minimal v4 snippet',
    feature: 'Basics',
    description: 'The smallest v4 setup runs unchanged: a cloud name, then source() with a public ID.',
    players: [{ options: { cloudName: 'demo' }, calls: [['source', 'sea_turtle']] }],
  },
  {
    id: 'api',
    title: 'Player API',
    feature: 'Basics',
    description: 'source() and play() in the same task as the factory: the player runs them once it is ready.',
    players: [{ options: { cloudName: 'demo' }, calls: [['source', 'sea_turtle'], ['play']] }],
  },
  {
    id: 'multiple-players',
    title: 'Multiple players',
    feature: 'Basics',
    description: 'Different options per player: none of them reaches another player.',
    players: [
      { label: 'Loops', options: { cloudName: 'demo', publicId: 'sea_turtle', loop: true } },
      { label: 'Sepia effect on the video', options: { cloudName: 'demo', publicId: 'dog', transformation: { effect: 'sepia' } } },
      {
        label: 'Jump controls and a blurred poster',
        options: { cloudName: 'demo', publicId: 'snow_horses', showJumpControls: true, posterOptions: { transformation: { effect: 'blur:300' } } },
      },
    ],
  },
];
