import type { Colors, PlayerOptions } from '../core/options/types.js';

/** The v4 color names (`colors` option), set on the root as `--color-<name>`; `theme.css` maps them onto the skin tokens. */
const COLOR_NAMES = ['base', 'accent', 'text'] as const;

/**
 * The v4 skin class and the given `colors`, before the layer loads: the lazy cover and the layer take their colors
 * from them. A color that is not given comes from the skin (`theme.css`), as in v4.
 */
export function setSkin(root: HTMLElement, skin: PlayerOptions['skin'] = 'dark', colors: Colors = {}): void {
  root.classList.add(`cld-video-player-skin-${skin}`);
  for (const name of COLOR_NAMES) if (colors[name]) root.style.setProperty(`--color-${name}`, colors[name]);
}

/** The ratio of the fluid layout (v4 `fluid`): full width, the height from `--cld-aspect-ratio` (`shell.css`). */
export function setAspectRatio(root: HTMLElement, ratio = '16:9'): void {
  root.style.setProperty('--cld-aspect-ratio', ratio.replace(':', ' / '));
}
