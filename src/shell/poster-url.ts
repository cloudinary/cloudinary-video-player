// The poster module (`esm/poster.js`), loaded by the shell next to the layer. Kept out of the
// loader: the source builder is about 5 KB gzip. The layer imports the same code.
import type { NormalizedOptions } from '../core/options/normalize.js';
import type { SourceOptions } from '../core/options/types.js';
import { buildSource, type Display } from '../core/source/build-source.js';

/** What the source URLs depend on in this page: the player width, the pixel ratio and HDR support. */
export const measureDisplay = (root: HTMLElement): Display => ({
  width: root.clientWidth || undefined,
  dpr: devicePixelRatio,
  hdr: matchMedia('(dynamic-range: high)').matches,
});

/** The poster URL of a source, the same one the layer shows (`''` when the source has none). */
export function posterOf(root: HTMLElement, publicId: string, own: SourceOptions | undefined, options: NormalizedOptions): string {
  return buildSource({ ...own, publicId }, options, measureDisplay(root)).poster?.url ?? '';
}
