import type { Preset } from './types.ts';

export const profiles: Preset[] = [
  {
    id: 'profiles',
    title: 'Player profile',
    feature: 'Profiles',
    // The profile of the v4 profiles demo: saved in the `prod` cloud, it sets colors, the jump
    // buttons and an `e_reverse` transformation. `player()` resolves once it applies.
    players: [{ factory: 'player', options: { cloudName: 'prod', profile: 'demo-profile', publicId: 'samples/sea-turtle' } }],
  },
];
