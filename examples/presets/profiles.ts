import type { Preset } from './types.ts';

export const profiles: Preset[] = [
  {
    id: 'profiles',
    title: 'Player profile',
    feature: 'Profiles',
    // The profile of the v4 profiles demo, saved in the `prod` cloud
    description: 'A saved profile sets colors, the jump buttons and a reverse transformation. player() resolves once it applies.',
    players: [{ factory: 'player', options: { cloudName: 'prod', profile: 'demo-profile', publicId: 'samples/sea-turtle' } }],
  },
  {
    id: 'saved-config',
    title: 'Saved video configuration',
    feature: 'Profiles',
    // `prod/cloudinary-marketing-video`: colors, chapters and a poster are saved for the video
    description:
      'The colors, chapters and poster are saved for the video in Cloudinary: the code has only its public ID. player() resolves once they apply. Options in the code win over the saved ones.',
    players: [
      { label: 'Saved configuration', factory: 'player', options: { cloudName: 'prod', publicId: 'cloudinary-marketing-video' } },
      {
        label: 'Own colors and title over the saved ones',
        factory: 'player',
        options: {
          cloudName: 'prod',
          publicId: 'cloudinary-marketing-video',
          colors: { base: '#22004D', accent: '#FA65C7' },
          title: 'Own title',
        },
      },
    ],
  },
];
