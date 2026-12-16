import type { NormalizedOptions } from '../core/options/normalize.js';
import type { SourceOptions } from '../core/options/types.js';
import { load } from './load-player.js';

const ignore = (): void => {};

/**
 * Paints the poster of a source on the `<video>` before any Video.js code runs (SC-012). The layer
 * shows the same URL: Video.js 10 reads the media's poster until `player.poster` is set. `current`
 * tells whether the source is still the one to paint when the poster module arrives.
 */
export function paintPoster(
  root: HTMLElement,
  media: HTMLVideoElement,
  publicId: string,
  own: SourceOptions | undefined,
  options: NormalizedOptions,
  current: () => boolean,
): void {
  // A failure here is reported by the layer, which loads the same code
  load('poster')
    .then(({ posterOf }) => {
      if (current()) media.poster = posterOf(root, publicId, own, options);
    })
    .catch(ignore);
}
