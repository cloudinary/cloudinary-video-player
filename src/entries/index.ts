// npm entry (`.` export). No side effects on import: call defineElement() to register <cld-video-player>.
import { setLayerLoader } from '../shell/load-player.js';

setLayerLoader(() => import('../player/index.js'));

export type { PlayerErrorData, PlayerEventMap, PlayerEventName } from '../core/events.js';
export type { PlayerOptions, SourceOptions } from '../core/options/types.js';
export { CldVideoPlayer, defineElement } from '../shell/element.js';
export { player, players, videoPlayer, videoPlayers, type PlayerTarget, type ReadyCallback } from '../shell/factories.js';
export { VideoPlayer, type PlayerEvent, type PlayerEventHandler, type SourceInput } from '../shell/video-player.js';
