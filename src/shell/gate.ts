import type { NormalizedOptions } from '../core/options/normalize.js';
import { whenActivated } from './lazy.js';
import { whenScheduled } from './schedule.js';

/**
 * Settles when the layer may load: at once by default, once a schedule window opens (FR-025), then on
 * a click or a scroll in lazy mode (FR-024). `requested` (`loadPlayer()`) opens both at once; it plays a lazy player only (v4).
 * `true` means the viewer clicked to play. It never settles after `signal` aborts (dispose).
 */
export async function whenLoadable(root: HTMLElement, options: NormalizedOptions, signal: AbortSignal, requested: Promise<void> = new Promise(() => {})): Promise<boolean> {
  const { lazy, schedule } = options;
  // Poster only while it waits: the native controls would play nothing (v4 removed them too). The layer draws its own.
  if (lazy || schedule) root.querySelector('video')?.removeAttribute('controls');
  if (schedule?.weekly) await Promise.race([whenScheduled(schedule.weekly, signal), requested]);
  return lazy ? whenActivated(root, lazy, signal, requested) : false;
}
