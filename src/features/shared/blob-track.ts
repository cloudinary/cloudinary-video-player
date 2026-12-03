// The tracks of fetched files (captions, chapters, seek thumbnails). The player fetches a file with the source's
// credentials and gives the `<track>` a Blob URL: the media element needs no `crossorigin` (v4 2ae0259f), and the
// browser parses the cues. A `<track>` without `src` and `addCue()` loses its cues in Chromium (log.md §13). A CSP
// that limits `media-src` must allow `blob:`.

/** The text of `url`, or `null` when it does not load (an HTTP error, the network, or `signal`). */
export async function fetchText(url: string, withCredentials: boolean, signal: AbortSignal): Promise<string | null> {
  try {
    const response = await fetch(url, { signal, ...(withCredentials && { credentials: 'include' }) });
    return response.ok ? await response.text() : null;
  } catch {
    // Network error or abort
    return null;
  }
}

/** Adds a track with `attributes` and the cues of `vtt`. Its mode is `disabled` until its feature sets one. */
export function addTrack(media: HTMLMediaElement, vtt: string, attributes: Partial<Pick<HTMLTrackElement, 'kind' | 'label' | 'srclang'>>): HTMLTrackElement {
  const src = URL.createObjectURL(new Blob([vtt], { type: 'text/vtt' }));
  const element = Object.assign(document.createElement('track'), { ...attributes, src });
  media.append(element);
  return element;
}

/** Removes a track that `addTrack` added, and its Blob URL. */
export function removeTrack(element: HTMLTrackElement): void {
  element.remove();
  URL.revokeObjectURL(element.src);
}
