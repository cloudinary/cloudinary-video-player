// The poster module (`esm/poster.js`), loaded by the shell next to the layer. Kept out of the
// loader, and small: it imports the option merge and the poster, not the source builder. The layer
// gives the same URL: `buildSource` uses the same two functions.
import type { NormalizedOptions } from '../core/options/normalize.js';
import type { SourceOptions } from '../core/options/types.js';
import { mergeSource, type Display } from '../core/source/merge.js';
import { sourcePoster } from '../core/source/poster.js';

/** What the source URLs depend on in this page: the player width, the pixel ratio and HDR support. */
export const measureDisplay = (root: HTMLElement): Display => ({
  width: root.clientWidth || undefined,
  dpr: devicePixelRatio,
  hdr: matchMedia('(dynamic-range: high)').matches,
});

/** The poster URL of a source, the same one the layer shows (`''` when the source has none). */
export function posterOf(root: HTMLElement, publicId: string, own: SourceOptions | undefined, options: NormalizedOptions): string {
  return sourcePoster(mergeSource({ ...own, publicId }, options, measureDisplay(root)))?.url ?? '';
}
