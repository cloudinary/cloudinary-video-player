import { type PlaybackPosition, triggerHolds } from '../overlay.js';

/** The upcoming card hides this many seconds before the end, so it is gone when the next item starts (v4). */
export const UPCOMING_HIDE_BEFORE_END = 1.5;

/**
 * Whether the upcoming card shows at `position`: from `delay` seconds before the end until
 * `UPCOMING_HIDE_BEFORE_END` seconds before it, never while the video loops (v4 `presentUpcoming`).
 */
export function showsUpcoming(position: PlaybackPosition, delay: number, loop: boolean): boolean {
  return !loop && triggerHolds({ beforeEnd: delay }, position) && !triggerHolds({ beforeEnd: UPCOMING_HIDE_BEFORE_END }, position);
}
