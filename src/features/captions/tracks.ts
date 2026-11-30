// The caption files of a source as removable `<track>` elements (T093). The player fetches each file, with the
// source's credentials, and gives the browser a Blob URL: the media element needs no `crossorigin` (v4 2ae0259f),
// and the browser parses the cues. A `<track>` without `src` and `addCue()` loses its cues in Chromium (log.md §13).
// A CSP that limits `media-src` must allow `blob:`.
import type { TextTrackSpec } from '../../core/tracks/text-tracks.js';
import { parseSrt } from '../../core/tracks/srt.js';
import { fetchTranscript, parseTranscript } from '../../core/tracks/transcript.js';
import { toVtt } from '../../core/tracks/vtt.js';

/**
 * The WebVTT text of `spec`, or `null` when it does not load. A VTT file stays as it is (its markup is the
 * author's); SRT and transcripts become WebVTT, the transcript word highlight in `<b>`.
 */
export async function fetchVtt(spec: TextTrackSpec, withCredentials: boolean, signal: AbortSignal): Promise<string | null> {
  if (spec.origin === 'transcript') {
    const segments = await fetchTranscript(spec.url, { signal, withCredentials });
    return segments && toVtt(parseTranscript(segments, spec.transcript));
  }
  try {
    const response = await fetch(spec.url, { signal, ...(withCredentials && { credentials: 'include' }) });
    if (!response.ok) return null;
    const text = await response.text();
    return spec.origin === 'srt' ? toVtt(parseSrt(text)) : text;
  } catch {
    // Network error or abort
    return null;
  }
}

/** Adds the track of `spec` with the cues of `vtt`. Its mode is `disabled` until the feature selects it. */
export function addTrack(media: HTMLMediaElement, { kind, label, language }: TextTrackSpec, vtt: string): HTMLTrackElement {
  const src = URL.createObjectURL(new Blob([vtt], { type: 'text/vtt' }));
  const element = Object.assign(document.createElement('track'), { kind, label, srclang: language, src });
  media.append(element);
  return element;
}

/** Removes a track that `addTrack` added. */
export function removeTrack(element: HTMLTrackElement): void {
  element.remove();
  URL.revokeObjectURL(element.src);
}
