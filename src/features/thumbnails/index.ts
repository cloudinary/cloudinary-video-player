// Seek thumbnails (T095, `seekThumbnails`, on by default as v4): the Cloudinary sprite of the asset as a
// `<track kind="metadata" label="thumbnails">`, which Video.js shows in the time slider preview of the skin. As the
// chapters, it is a Blob URL track (`shared/blob-track.ts`). A failed file gives no thumbnails; the video still plays.
import { warn } from '../../core/log.js';
import { thumbnailSpriteUrl } from '../../core/source/build-source.js';
import { thumbnailsVtt } from '../../core/tracks/thumbnails.js';
import type { FeatureContext, Teardown } from '../../player/context.js';
import { addTrack, fetchText, removeTrack } from '../shared/blob-track.js';

/** The sprite file with absolute image URLs, or `null` when it does not load (an HTTP error, the network, or `signal`). */
async function spriteText(url: string, withCredentials: boolean, signal: AbortSignal): Promise<string | null> {
  const text = await fetchText(url, withCredentials, signal);
  try {
    return text === null ? null : thumbnailsVtt(text, url);
  } catch {
    // An image path that is not a URL
    return null;
  }
}

// The time sliders the viewer pointed at or focused: the next sources show their thumbnails at once
const used = new WeakSet<Element>();

export function setup({ player, media, source, signal }: FeatureContext): Teardown {
  let element: HTMLTrackElement | null = null;
  // Video.js loads the sprite image once the track gives cues: only after the first use of the time slider, so a viewer
  // who never seeks downloads no image (v4 loaded the VTT file only)
  const slider = player.querySelector('media-time-slider');
  const show = (): void => {
    if (slider) used.add(slider);
    // Video.js reads the cues of a track that is not `disabled`
    if (element) element.track.mode = 'hidden';
  };
  if (slider && !used.has(slider)) {
    for (const type of ['pointerover', 'focusin']) slider.addEventListener(type, show, { once: true, signal });
  }

  const dropTrack = (): void => {
    if (element) removeTrack(element);
    element = null;
  };

  const fail = (): void => {
    warn('Seek thumbnails could not be loaded');
    dropTrack();
  };

  void spriteText(thumbnailSpriteUrl(source) as string, source.withCredentials, signal).then((vtt) => {
    // A late file of an earlier source would become the first thumbnails track, the one Video.js reads
    if (signal.aborted) return;
    if (!vtt) {
      fail();
      return;
    }
    element = addTrack(media, vtt, { kind: 'metadata', label: 'thumbnails' });
    element.addEventListener('error', fail, { signal });
    if (!slider || used.has(slider)) show();
  });

  return dropTrack;
}
