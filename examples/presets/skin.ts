import type { Preset } from './types.ts';

export const skin: Preset[] = [
  {
    id: 'light-skin',
    title: 'Light skin',
    feature: 'Skin',
    players: [{ options: { cloudName: 'demo', skin: 'light' }, source: 'sea_turtle' }],
  },
  {
    id: 'colors',
    title: 'Custom colors',
    feature: 'Skin',
    // One player per skin: a color that is not given comes from the skin
    players: [
      { options: { cloudName: 'demo', colors: { base: '#1a2b4c', accent: '#ffb000' } }, source: 'sea_turtle' },
      { options: { cloudName: 'demo', skin: 'light', colors: { accent: '#c8102e' } }, source: 'dog' },
    ],
  },
];
