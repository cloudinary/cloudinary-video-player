// Seek thumbnails (T095, `seekThumbnails`, on by default as v4): the Cloudinary sprite of the asset as a
// `<track kind="metadata" label="thumbnails">`, which Video.js shows in the time slider preview of the skin. As the
// chapters, the file is fetched with the source's credentials and given to the track as a Blob URL, so the media needs
// no `crossorigin`. A failed file gives no thumbnails; the video still plays.
import { warn } from '../../core/log.js';
import { thumbnailSpriteUrl } from '../../core/source/build-source.js';
import { thumbnailsVtt } from '../../core/tracks/thumbnails.js';
import type { FeatureContext, Teardown } from '../../player/context.js';

/** The sprite file with absolute image URLs, or `null` when it does not load (an HTTP error, the network, or `signal`). */
async function spriteText(url: string, withCredentials: boolean, signal: AbortSignal): Promise<string | null> {
  try {
    const response = await fetch(url, { signal, ...(withCredentials && { credentials: 'include' }) });
    return response.ok ? thumbnailsVtt(await response.text(), url) : null;
  } catch {
    // Network error, abort, or an image path that is not a URL
    return null;
  }
}

export function setup({ media, source, signal }: FeatureContext): Teardown {
  let element: HTMLTrackElement | null = null;

  const removeTrack = (): void => {
    if (!element) return;
    element.remove();
    URL.revokeObjectURL(element.src);
    element = null;
  };

  const fail = (): void => {
    warn('Seek thumbnails could not be loaded');
    removeTrack();
  };

  void spriteText(thumbnailSpriteUrl(source) as string, source.withCredentials, signal).then((vtt) => {
    // A late file of an earlier source would become the first thumbnails track, the one Video.js reads
    if (signal.aborted) return;
    if (!vtt) {
      fail();
      return;
    }
    const src = URL.createObjectURL(new Blob([vtt], { type: 'text/vtt' }));
    element = Object.assign(document.createElement('track'), { kind: 'metadata', label: 'thumbnails', src });
    element.addEventListener('error', fail, { signal });
    media.append(element);
    // Loads the file; Video.js reads the cues of a track that is not `disabled`
    element.track.mode = 'hidden';
  });

  return removeTrack;
}
