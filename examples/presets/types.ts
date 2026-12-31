import type { PlayerOptions } from 'cloudinary-video-player';

/** A player method and its arguments, for example `['playlist', ['dog', 'sea_turtle'], { autoAdvance: 0 }]`. */
export type PlayerCall = readonly [method: string, ...args: unknown[]];

/** One player of a preset: the flat options a customer passes (`publicId` included), and calls made right after creation. */
export interface PresetPlayer {
  options: PlayerOptions;
  /** What this player shows, for a preset with more than one player. */
  label?: string;
  /** `player`: `await player()`, which applies the saved profile or per-asset configuration first. Default: `videoPlayer()`. */
  factory?: 'player';
  /** Called on the player in the same task as its creation; the code panel shows them. */
  calls?: PlayerCall[];
}

/** A preset is data: `player.html?preset=<id>` renders it (test-plan.md §4). */
export interface Preset {
  id: string;
  title: string;
  feature: string;
  /** One or two sentences under the title: what to look at. */
  description?: string;
  players: PresetPlayer[];
  /** `scroll` leaves room for lazy loading, autoplay on scroll and floating. */
  layout?: 'scroll';
}
