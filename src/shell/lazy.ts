import type { LazyOptions } from '../core/options/types.js';

/**
 * Lazy mode (FR-024): a play button over the poster. Settles with `true` on a click of the button or
 * the player or on `requested` (`loadPlayer()`, v4: the viewer wants to play), or with `false` when the
 * player scrolls into view with `loadOnScroll`. The cover then stays busy until the shell removes it (`removeLazyCover`); abort
 * removes it. It never settles after `signal` aborts.
 */
export function whenActivated(root: HTMLElement, lazy: true | LazyOptions, signal: AbortSignal, requested?: Promise<void>): Promise<boolean> {
  const { loadOnScroll, label = 'Play video' }: LazyOptions = lazy === true ? {} : lazy;
  return new Promise((resolve) => {
    if (signal.aborted) return;
    // The cover carries the skin theme, so the skin tokens style the button before the layer loads
    const cover = root.appendChild(document.createElement('div'));
    cover.className = 'media-skin cld-lazy';
    cover.dataset.theme = 'compat';
    const button = cover.appendChild(document.createElement('button'));
    button.type = 'button';
    button.className = 'cld-lazy-play';
    button.ariaLabel = label;

    let observer: IntersectionObserver | undefined;
    const close = (): void => {
      cover.remove();
      observer?.disconnect();
      root.removeEventListener('click', onClick);
    };
    const open = (play: boolean): void => {
      observer?.disconnect();
      root.removeEventListener('click', onClick);
      // Loading feedback until the layer is up
      cover.ariaBusy = 'true';
      button.ariaDisabled = 'true';
      resolve(play);
    };
    // A click on the poster loads the player too (v4); Enter and Space on the button are clicks
    const onClick = (): void => open(true);
    root.addEventListener('click', onClick);
    signal.addEventListener('abort', close, { once: true });
    void requested?.then(() => !signal.aborted && open(true));
    if (loadOnScroll) {
      // v4 threshold: a quarter of the player in view
      observer = new IntersectionObserver((entries) => entries.some((entry) => entry.isIntersecting) && open(false), { threshold: 0.25 });
      observer.observe(root);
    }
  });
}

/** Removes the busy lazy cover once the layer is up or failed. Focus on the button moves to the skin's play button. */
export function removeLazyCover(root: HTMLElement): void {
  const cover = root.querySelector('.cld-lazy');
  if (!cover) return;
  const focused = cover.contains(document.activeElement);
  cover.remove();
  if (focused) root.querySelector<HTMLElement>('media-play-button')?.focus();
}
