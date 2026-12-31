// The caption files of a source as WebVTT text (T093), for the Blob URL tracks of `shared/blob-track.ts`.
import type { TextTrackSpec } from '../../core/tracks/text-tracks.js';
import { parseSrt } from '../../core/tracks/srt.js';
import { fetchTranscript, parseTranscript } from '../../core/tracks/transcript.js';
import { toVtt } from '../../core/tracks/vtt.js';
import { fetchText } from '../shared/blob-track.js';

/**
 * The WebVTT text of `spec`, or `null` when it does not load. A VTT file stays as it is (its markup is the
 * author's); SRT and transcripts become WebVTT, the transcript word highlight in `<b>`.
 */
export async function fetchVtt(spec: TextTrackSpec, withCredentials: boolean, signal: AbortSignal): Promise<string | null> {
  if (spec.origin === 'transcript') {
    const segments = await fetchTranscript(spec.url, { signal, withCredentials });
    return segments && toVtt(parseTranscript(segments, spec.transcript));
  }
  const text = await fetchText(spec.url, withCredentials, signal);
  return text !== null && spec.origin === 'srt' ? toVtt(parseSrt(text)) : text;
}
