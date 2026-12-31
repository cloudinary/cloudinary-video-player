/**
 * The seam between the shell (≤ 9 KB gzip, loaded first) and the layer (Video.js 10, loaded later), research.md R-09.
 * The shell never imports the layer: it gets a `LoadLayer` function and talks to the `Layer` it returns.
 */
import type { PlayerEventArgs, PlayerEventName } from '../core/events.js';
import type { NormalizedOptions } from '../core/options/normalize.js';
import type { SourceOptions } from '../core/options/types.js';
import type { Overlay, OverlaySpec } from '../core/overlay.js';
import type { ByTagOptions, PlaylistItem, PlaylistLink } from '../core/playlist/types.js';
import type { fetchConfig } from '../core/video-service.js';
import type { PlaylistController } from './playlist.js';
import type { readOptions } from './read-options.js';
import type { whenScheduled } from './schedule.js';

/** Dispatches one public event to the player's listeners (contracts/events.md). */
export type Emit = <K extends PlayerEventName>(type: K, ...args: PlayerEventArgs<K>) => void;

/** What the shell gives the layer. */
export interface LayerInit {
  /** The root element (`el()`): `<cld-video-player>`, or the wrapper the shell put around the `<video>`. */
  readonly root: HTMLElement;
  /** The integrator's `<video>`: the layer adopts it as the media and keeps its identity (S-7). */
  readonly media: HTMLVideoElement;
  readonly options: NormalizedOptions;
  readonly emit: Emit;
  /** A queued `source()` or playlist replaced the source of the options: that one never loads. */
  readonly replaced?: boolean;
}

/** Live values of a ready player. */
export interface LayerState {
  readonly currentPublicId: string;
  readonly currentSourceUrl: string;
  readonly currentPoster: string;
  readonly duration: number;
  readonly currentTime: number;
  readonly volume: number;
  readonly muted: boolean;
  readonly maximized: boolean;
  readonly loop: boolean;
  readonly controls: boolean;
  readonly fluid: boolean;
}

/** The player layer as the shell sees it. At `ready` the shell replays its queue on these methods. */
export interface Layer {
  source(publicId: string, options?: SourceOptions): void;
  play(): void;
  pause(): void;
  stop(): void;
  setMuted(muted: boolean): void;
  setVolume(volume: number): void;
  seek(time: number): void;
  setLoop(loop: boolean): void;
  setControls(controls: boolean): void;
  setFluid(fluid: boolean): void;
  maximize(): void;
  exitMaximize(): void;
  /** An overlay of the current source, once its code loads (FR-039). */
  addOverlay(spec: OverlaySpec): Promise<Overlay>;
  /** Adds the controls and the auto-advance of `playlist` (FR-021), until its `signal` aborts. */
  attachPlaylist(playlist: PlaylistLink): void;
  /** The playlist items of the videos with `tag`; rejects when the cloud gives no list. */
  sourcesByTag(tag: string, options?: ByTagOptions): Promise<PlaylistItem[]>;
  readonly state: LayerState;
  /** The Video.js 10 player element (FR-035): an escape hatch with no stability promise. */
  readonly videojs: HTMLElement;
  dispose(): void;
}

/** The layer module (`esm/player.js` on the CDN, a lazy chunk on npm). */
export interface LayerModule {
  createLayer(init: LayerInit): Layer;
}

/** The poster module (`esm/poster.js`): the source builder, too big for the loader, shared with the layer. */
export interface PosterModule {
  posterOf(root: HTMLElement, publicId: string, own: SourceOptions | undefined, options: NormalizedOptions): string;
}

/** Loads the lazy modules: bundler imports for npm, URLs computed from the loader script for the CDN. */
export interface Loaders {
  readonly player: () => Promise<LayerModule>;
  readonly poster: () => Promise<PosterModule>;
  /** The option reading (`esm/options.js`): attributes, aliases and defaults, for every player. */
  readonly options: () => Promise<OptionsModule>;
  /** The option report of debug mode (log.md §10): loaded only with `debug: true`. */
  readonly report: () => Promise<ReportModule>;
  /** The saved-configuration fetch (`esm/config.js`): loaded only by `player()` and `<cld-video-player>`. */
  readonly config: () => Promise<ConfigModule>;
  /** The weekly schedule (`esm/schedule.js`): loaded only with the `schedule` option. */
  readonly schedule: () => Promise<ScheduleModule>;
  /** The playlist (`esm/playlist.js`): loaded on the first `playlist()` or `playlistByTag()` call. */
  readonly playlist: () => Promise<PlaylistModule>;
}

export interface OptionsModule {
  readOptions: typeof readOptions;
}

export interface PlaylistModule {
  PlaylistController: typeof PlaylistController;
}

export interface ConfigModule {
  fetchConfig: typeof fetchConfig;
}

export interface ScheduleModule {
  whenScheduled: typeof whenScheduled;
}

export interface ReportModule {
  debugReport(...layers: Array<Record<string, unknown>>): string[];
}
