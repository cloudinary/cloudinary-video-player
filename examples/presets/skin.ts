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
    // One player per skin: a color that is not given comes from the skin. The bar shows the base at 60%: a lighter
    // base than this puts the white text below 4.5:1 over a bright frame.
    players: [
      { options: { cloudName: 'demo', colors: { base: '#0a1530', accent: '#ffb000' } }, source: 'sea_turtle' },
      { options: { cloudName: 'demo', skin: 'light', colors: { accent: '#c8102e' } }, source: 'dog' },
    ],
  },
  {
    id: 'font-face',
    title: 'Custom font',
    feature: 'Skin',
    // A font the page has (a system font here): the player sets it and loads none
    players: [{ options: { cloudName: 'demo', fontFace: 'Georgia', title: 'Sea turtle', description: 'In Georgia' }, source: 'sea_turtle' }],
  },
];
