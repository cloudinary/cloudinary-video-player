// npm entry (`.` export). No side effects on import: call defineElement() to register <cld-video-player>.
import { setLoaders } from '../shell/load-player.js';

setLoaders({ player: () => import('../player/index.js'), poster: () => import('../shell/poster-url.js'), report: () => import('../core/options/validate.js') });

export type { PlayerErrorData, PlayerEventMap, PlayerEventName } from '../core/events.js';
export type { PlayerOptions, SourceOptions } from '../core/options/types.js';
export type { Overlay, OverlayAction, OverlaySpec, OverlayText, OverlayTrigger } from '../core/overlay.js';
export type { PlaylistOptions } from '../core/playlist/state.js';
export type { ByTagOptions, ListResource, Playlist, PlaylistItem, PlaylistItemChange } from '../core/playlist/types.js';
export { CldVideoPlayer, defineElement } from '../shell/element.js';
export { player, players, videoPlayer, videoPlayers, type PlayerTarget, type ReadyCallback } from '../shell/factories.js';
export { VideoPlayer, type PlayerEvent, type PlayerEventHandler, type SourceInput } from '../shell/video-player.js';
