import type { Preset } from './types.ts';

export const poster: Preset[] = [
  {
    id: 'poster',
    title: 'Saved poster',
    feature: 'Poster',
    // No `poster` option: the poster saved for the video, painted before the player files load (FR-038).
    // `player()` asks for the saved configuration too; the poster stays the same when it arrives.
    players: [{ factory: 'player', options: { cloudName: 'demo', publicId: 'sea_turtle' } }],
  },
];
