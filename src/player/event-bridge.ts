import { createExtendedEvents, type MediaState } from '../core/events.js';
import type { NormalizedOptions } from '../core/options/normalize.js';
import type { Emit } from '../shell/types.js';
import type { VideojsPlayer } from './element.js';

/** Media events that are public as they are (contracts/events.md). `error` goes through the fallback first. */
const MEDIA_EVENTS = [
  'loadstart', 'suspend', 'abort', 'emptied', 'stalled', 'loadedmetadata', 'loadeddata', 'canplay',
  'canplaythrough', 'playing', 'waiting', 'seeking', 'seeked', 'ended', 'durationchange', 'timeupdate',
  'progress', 'play', 'pause', 'ratechange', 'volumechange',
] as const;

export interface EventBridge {
  /** Call on a source change: `videoload`, `start` and the milestones fire again. */
  reset(): void;
  dispose(): void;
}

/**
 * Media events and player state → public events on the shell's listeners (research.md R-03),
 * plus the extended events (`videoload`, `start`, `seek`, milestones, …) from `src/core/events.ts`.
 */
export function bridgeEvents(media: HTMLVideoElement, player: VideojsPlayer, options: NormalizedOptions, emit: Emit): EventBridge {
  const abort = new AbortController();
  const extended = createExtendedEvents(
    // Set by DEFAULTS; the type keeps every option optional
    { playedEventPercents: options.playedEventPercents as number[], playedEventTimes: options.playedEventTimes, muted: media.muted },
    emit,
  );
  const handlers: Partial<Record<string, (state: MediaState) => void>> = extended.handlers;
  for (const type of MEDIA_EVENTS) {
    media.addEventListener(type, () => {
      emit(type);
      handlers[type]?.(media);
    }, { signal: abort.signal });
  }
  let fullscreen = player.store.isFullscreen;
  const unsubscribe = player.store.subscribe(() => {
    if (player.store.isFullscreen === fullscreen) return;
    fullscreen = player.store.isFullscreen;
    emit('fullscreenchange');
  });
  return {
    reset: extended.reset,
    dispose: () => {
      abort.abort();
      unsubscribe();
    },
  };
}
