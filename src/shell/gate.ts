import type { NormalizedOptions } from '../core/options/normalize.js';
import { whenActivated } from './lazy.js';
import { load } from './load-player.js';

/**
 * Settles when the layer may load: at once by default, once a schedule window opens (FR-025), then on
 * a click or a scroll in lazy mode (FR-024). `requested` (`loadPlayer()`) opens both at once; it plays a lazy player only (v4).
 * `true` means the viewer clicked to play. It never settles after `signal` aborts (dispose).
 */
export async function whenLoadable(root: HTMLElement, options: NormalizedOptions, signal: AbortSignal, requested: Promise<void> = new Promise(() => {})): Promise<boolean> {
  const { lazy, schedule } = options;
  // Poster only while it waits: the native controls would play nothing (v4 removed them too). The layer draws its own.
  if (lazy || schedule) root.querySelector('video')?.removeAttribute('controls');
  // The schedule code loads only with a schedule; a failed load rejects, so the player stays closed
  const { weekly } = schedule ?? {};
  if (weekly) await Promise.race([load('schedule').then(({ whenScheduled }) => whenScheduled(weekly, signal)), requested]);
  return lazy ? whenActivated(root, lazy, signal, requested) : false;
}
