import { parseTiming, toLines } from './vtt.js';

/**
 * The seek-thumbnail file at `url` with absolute image URLs. The track reads it from a Blob URL, which no relative
 * URL resolves against; the Cloudinary sprite file names its image relative to itself. The rest stays as it is.
 */
export function thumbnailsVtt(vtt: string, url: string): string {
  const lines = toLines(vtt);
  return lines
    .map((line, index) => (index && parseTiming(lines[index - 1] as string) && line.trim() ? new URL(line.trim(), url).href : line))
    .join('\n');
}
