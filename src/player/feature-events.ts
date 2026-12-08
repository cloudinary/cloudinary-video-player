import type { PlayerEventMap, PlayerEventName } from '../core/events.js';
import type { Emit } from '../shell/types.js';
import type { FeatureContext } from './context.js';

// Once per source, and often before a feature chunk loads: a feature that sets up later still gets them
const REPLAYED: ReadonlySet<PlayerEventName> = new Set(['videoload', 'start']);

type Listener = (type: PlayerEventName, eventData: unknown) => void;

export interface FeatureEvents {
  /** Sends a public event on, and to the features that listen to it. */
  readonly emit: Emit;
  /** The `on` of one feature context: its listeners go when `signal` aborts. */
  readonly listen: (signal: AbortSignal) => FeatureContext['on'];
  /** Call on a source change: the events of the last source do not replay. */
  readonly reset: () => void;
}

/** The public events of a layer, for the features that report them (analytics). */
export function featureEvents(send: Emit): FeatureEvents {
  const listeners = new Set<Listener>();
  const fired = new Set<PlayerEventName>();

  const emit: Emit = (type, ...args) => {
    send(type, ...args);
    if (REPLAYED.has(type)) fired.add(type);
    // A listener that a source change removes on the way gets no more
    for (const listener of listeners) {
      try {
        listener(type, args[0]);
      } catch (error) {
        // A broken feature never stops the events
        reportError(error);
      }
    }
  };

  const listen = (signal: AbortSignal): FeatureContext['on'] => (type, handler) => {
    // A feature that sets up after its source changed
    if (signal.aborted) return;
    const listener: Listener = (emitted, eventData) => {
      if (emitted === type) handler(eventData as PlayerEventMap[typeof type]);
    };
    listeners.add(listener);
    signal.addEventListener('abort', () => listeners.delete(listener), { once: true });
    if (fired.has(type)) listener(type, undefined);
  };

  return { emit, listen, reset: () => fired.clear() };
}
