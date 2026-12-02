// The floating player (T108, v4 `floatingWhenNotVisible: 'left' | 'right'`): once the player has played, it floats in
// that bottom corner of the window while less than half of it is in the viewport, and goes back when it is in view
// again, as v4 (also when paused). Its place in the page stays (shell CSS). Its close button stops floating for the
// life of the player (v4); the playback goes on.
import type { FeatureContext, Teardown } from '../../player/context.js';
import { closeButton } from '../shared/close-button.js';

// v4 `fraction`
const VISIBLE = 0.5;

interface FloatState {
  played: boolean;
  visible: boolean;
  closed: boolean;
}

// Per player, across its sources: a floating player stays floating for the next source
const states = new WeakMap<Element, FloatState>();

export function setup({ media, root, player, options, signal }: FeatureContext): Teardown {
  const state = states.get(player) ?? { played: false, visible: true, closed: false };
  states.set(player, state);
  if (state.closed) return;
  // A play before the chunk loaded
  state.played ||= !media.paused;

  const container = player.querySelector('media-container') as HTMLElement;
  const float = (on: boolean): void => {
    root.classList.toggle('cld-floating', on);
    root.classList.toggle('cld-floating-left', on && options.floatingWhenNotVisible === 'left');
  };
  // Not in fullscreen (the `f` key, a double click): the full player there, with its fullscreen button
  const update = (): void => float(!state.closed && state.played && !state.visible && !document.fullscreenElement);
  // The player's place in the page, which stays while it floats
  const observer = new IntersectionObserver(([entry]) => {
    state.visible = (entry?.intersectionRatio ?? 0) >= VISIBLE;
    update();
  }, { threshold: VISIBLE });
  observer.observe(root);
  media.addEventListener('play', () => {
    state.played = true;
    update();
  }, { signal });
  document.addEventListener('fullscreenchange', update, { signal });

  // In the top end corner, in place of the top controls, while the player floats (shell CSS); the big play button
  // surface, as it is over the video. Not in the controls: they can be off, or hidden until the source starts.
  const close = closeButton('video-controls-center-button cld-floating-close', () => {
    state.closed = true;
    observer.disconnect();
    update();
    // The player is back in its place, out of view: the focus goes with it, and the page does not scroll
    container.focus({ preventScroll: true });
  });
  container.append(close);
  update();

  return () => {
    observer.disconnect();
    close.remove();
    float(false);
  };
}
