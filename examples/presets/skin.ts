import type { Preset } from './types.ts';

export const skin: Preset[] = [
  {
    id: 'light-skin',
    title: 'Light skin',
    feature: 'Skin',
    players: [{ options: { cloudName: 'demo', publicId: 'sea_turtle', skin: 'light' } }],
  },
  {
    id: 'colors',
    title: 'Custom colors',
    feature: 'Skin',
    // The bar shows the base at 60%: a lighter base than this puts the white text below 4.5:1 over a bright frame.
    description: 'One player per skin: a color that is not given comes from the skin.',
    players: [
      { label: 'Custom base and accent colors', options: { cloudName: 'demo', publicId: 'sea_turtle', colors: { base: '#0a1530', accent: '#ffb000' } } },
      { label: 'Light skin with a red accent', options: { cloudName: 'demo', publicId: 'dog', skin: 'light', colors: { accent: '#c8102e' } } },
    ],
  },
  {
    id: 'font-face',
    title: 'Custom font',
    feature: 'Skin',
    description: 'A font the page has (a system font here): the player sets it and loads none.',
    players: [{ options: { cloudName: 'demo', publicId: 'sea_turtle', fontFace: 'Georgia', title: 'Sea turtle', description: 'In Georgia' } }],
  },
];
