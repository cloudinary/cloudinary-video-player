import type { Preset } from './types.ts';

export const basics: Preset[] = [
  {
    id: 'minimal-v4',
    title: 'Minimal v4 snippet',
    feature: 'Basics',
    players: [{ options: { cloudName: 'demo' }, source: 'sea_turtle' }],
  },
  {
    id: 'api',
    title: 'Player API',
    feature: 'Basics',
    // `source()` and `play()` in the same task as the factory: the player runs them once it is ready
    players: [{ options: { cloudName: 'demo' }, source: 'sea_turtle', calls: [['play']] }],
  },
  {
    id: 'multiple-players',
    title: 'Multiple players',
    feature: 'Basics',
    // Different options per player: none of them reaches another player
    players: [
      { options: { cloudName: 'demo', loop: true }, source: 'sea_turtle' },
      { options: { cloudName: 'demo', transformation: { effect: 'sepia' } }, source: 'dog' },
      { options: { cloudName: 'demo', showJumpControls: true, posterOptions: { transformation: { effect: 'blur:300' } } }, source: 'snow_horses' },
    ],
  },
];
