import type { PlayerOptions } from '../core/options/types.js';

/** The ratio of the fluid layout (v4 `fluid`): full width, the height from `--cld-aspect-ratio` (`shell.css`). */
export function setAspectRatio(root: HTMLElement, ratio = '16:9'): void {
  root.style.setProperty('--cld-aspect-ratio', ratio.replace(':', ' / '));
}

/** The box ratio: `aspectRatio`, else `width`:`height` (Video.js 8 size), else none (16:9 until the video gives its own). */
export const boxRatio = ({ aspectRatio, width, height }: PlayerOptions): string | undefined =>
  aspectRatio ?? (isPixels(width) && isPixels(height) ? `${width}:${height}` : undefined);

/** The box (Video.js 10 layout, `shell.css`): full width up to `width` px, with the `boxRatio` ratio. */
export function setBox(root: HTMLElement, options: PlayerOptions): void {
  setAspectRatio(root, boxRatio(options));
  root.style.maxWidth = isPixels(options.width) ? `${options.width}px` : '';
}

// An attribute can give a string ("20%"): only a positive number is a size in px
const isPixels = (value: unknown): value is number => typeof value === 'number' && value > 0;
