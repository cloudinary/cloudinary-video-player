import type { Emit } from '../shell/types.js';
import type { AdHooks } from './context.js';

// While the content waits for a pre-roll, its play and pause are not public: the content did not start
const HELD_EVENTS: ReadonlySet<string> = new Set(['play', 'playing', 'pause', 'timeupdate', 'waiting']);

const ignore = (): void => {};

export interface AdGate {
  /** For the ads chunk. */
  readonly hooks: AdHooks;
  /** A media event that is not public now: all of them during an ad break, the play events while the content waits. */
  hides(type: string): boolean;
  /** A play request (`play()`), in the integrator's user gesture when there is one. */
  requestPlay(): void;
  /** The content ended: settles when the public `ended` may go, or `undefined` for at once. */
  contentEnded(): Promise<void> | undefined;
}

/**
 * The ad gate of a player (R-04): the content waits for a pre-roll from its first play request, for at most
 * `prerollTimeout` ms, also while the ads chunk and the IMA SDK load. Create it before the event bridge: its `play`
 * listener must run first.
 */
export function createAdGate(media: HTMLVideoElement, prerollTimeout: number, emit: Emit, signal: AbortSignal): AdGate {
  let released = false;
  let holding = false;
  let active = false;
  let inContent = false;
  let requested = false;
  // The `pause` event of the gate's own pause is never public, also when it comes after the hold or the break
  let ownPause = false;
  let timer = 0;
  let onPlayRequest = ignore;
  let onEnded: () => Promise<void> | undefined = () => undefined;

  const release = (): void => {
    if (released) return;
    released = true;
    window.clearTimeout(timer);
    if (holding && !active) void media.play().catch(ignore);
    holding = false;
  };

  const pause = (): void => {
    if (media.paused) return;
    ownPause = true;
    media.pause();
  };

  const requestPlay = (): void => {
    if (released) return;
    if (!requested) {
      requested = true;
      timer = window.setTimeout(() => {
        emit('adtimeout');
        release();
      }, prerollTimeout);
    }
    onPlayRequest();
  };

  media.addEventListener(
    'play',
    () => {
      // An ad in the content `<video>` plays it; else the content waits under the ad
      if (active) {
        if (!inContent) pause();
        return;
      }
      if (released) return;
      holding = true;
      pause();
      requestPlay();
    },
    { signal },
  );
  signal.addEventListener('abort', () => window.clearTimeout(timer), { once: true });

  return {
    hooks: {
      get released() {
        return released;
      },
      onPlayRequest: (hook) => {
        onPlayRequest = hook;
        if (requested && !released) hook();
      },
      setBreak: (on, ad = false) => {
        active = on;
        inContent = on && ad;
        if (on) window.clearTimeout(timer);
      },
      release,
      onEnded: (hook) => {
        onEnded = hook;
      },
    },
    hides: (type) => {
      if (type === 'pause' && ownPause) {
        ownPause = false;
        return true;
      }
      return active || (holding && HELD_EVENTS.has(type));
    },
    requestPlay,
    contentEnded: () => onEnded(),
  };
}
