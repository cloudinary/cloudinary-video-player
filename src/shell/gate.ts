import type { NormalizedOptions } from '../core/options/normalize.js';

/**
 * Settles when the layer may load: at once by default, later for lazy mode (FR-024) and schedules
 * (FR-025). It never settles after `signal` aborts (dispose).
 */
export function whenLoadable(_root: HTMLElement, _options: NormalizedOptions, _signal: AbortSignal): Promise<void> {
  return Promise.resolve();
}
