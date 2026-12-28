import type { Colors, PlayerOptions } from '../core/options/types.js';

/** The v4 color names (`colors` option), set on the root as `--color-<name>`; `theme.css` maps them onto the skin tokens. */
const COLOR_NAMES = ['base', 'accent', 'text'] as const;

export type Skin = NonNullable<PlayerOptions['skin']>;
export const SKINS: readonly Skin[] = ['dark', 'light'];

/**
 * The v4 skin class and the given `colors`, before the layer loads: the lazy cover and the layer take their colors
 * from them. A color that is not given comes from the skin (`theme.css`), as in v4. Called again, it replaces the
 * skin class and keeps the colors set before.
 */
export function setSkin(root: HTMLElement, skin: Skin = 'dark', colors: Colors = {}): void {
  for (const name of SKINS) root.classList.toggle(`cld-video-player-skin-${name}`, name === skin);
  for (const name of COLOR_NAMES) if (colors[name]) root.style.setProperty(`--color-${name}`, colors[name]);
}

/** The ratio of the fluid layout (v4 `fluid`): full width, the height from `--cld-aspect-ratio` (`shell.css`). */
export function setAspectRatio(root: HTMLElement, ratio = '16:9'): void {
  root.style.setProperty('--cld-aspect-ratio', ratio.replace(':', ' / '));
}

/** The box ratio: `aspectRatio`, else `width`:`height` (Video.js 8 size), else none (16:9 until the video gives its own). */
export const boxRatio = ({ aspectRatio, width, height }: PlayerOptions): string | undefined =>
  aspectRatio ?? (isPixels(width) && isPixels(height) ? `${width}:${height}` : undefined);

/** The box (`shell.css`): `width` px or the full width, never wider than its container, with the `boxRatio` ratio. */
export function setBox(root: HTMLElement, options: PlayerOptions): void {
  setAspectRatio(root, boxRatio(options));
  // An empty value removes the property
  root.style.setProperty('--cld-width', isPixels(options.width) ? `${options.width}px` : '');
}

// An attribute can give a string ("20%"): only a positive number is a size in px
const isPixels = (value: unknown): value is number => typeof value === 'number' && value > 0;
