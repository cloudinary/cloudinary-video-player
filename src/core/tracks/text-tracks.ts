/**
 * `textTracks` → the caption and subtitle tracks of a source (data-model §6), as v4 `setTextTracks`: one
 * track per `captions` and `subtitles` entry, in key order. The file type comes from the URL path; without
 * a URL, a Cloudinary asset gets its auto-generated transcript.
 */
import type { TextTrack, TextTrackOptions, TextTracks } from '../options/types.js';
import { type AssetTarget, type QueryParams, transcriptUrl } from '../video-service.js';
import type { TranscriptOptions } from './transcript.js';

/** Where the cues come from. `transcript`: the Cloudinary auto-generated transcript (video service). */
export type TextTrackOrigin = 'vtt' | 'srt' | 'transcript';

/** One caption or subtitle track of a source. */
export interface TextTrackSpec {
  readonly kind: 'captions' | 'subtitles';
  readonly label: string;
  /** Language code; `''` when not set. */
  readonly language: string;
  /** Selected when the source loads. */
  readonly default: boolean;
  readonly origin: TextTrackOrigin;
  readonly url: string;
  /** How the words become cues. Transcripts only. */
  readonly transcript?: TranscriptOptions;
}

const ORIGINS: Readonly<Record<string, TextTrackOrigin>> = { vtt: 'vtt', srt: 'srt', transcript: 'transcript' };

// The extension of the URL path, so that a query string does not hide it (v4 read the end of the URL)
const originOf = (url: string): TextTrackOrigin | undefined =>
  ORIGINS[/\.(\w+)$/.exec(url.split(/[?#]/, 1)[0] as string)?.[1]?.toLowerCase() ?? ''];

function toSpec(kind: TextTrackSpec['kind'], track: TextTrack, options: TextTrackOptions, asset: AssetTarget | undefined, query: QueryParams): TextTrackSpec[] {
  const { url, language = '' } = track;
  // v4 skipped a file of another type; a raw URL has no transcript
  const origin = url ? originOf(url) : asset && 'transcript';
  if (!origin) return [];
  return [{
    kind,
    label: track.label ?? (origin === 'transcript' ? 'Captions' : 'Subtitles'),
    language,
    default: track.default === true,
    origin,
    url: url ?? transcriptUrl(asset as AssetTarget, language, query),
    // The track's own values win over `textTracks.options`
    ...(origin === 'transcript' && {
      transcript: {
        maxWords: track.maxWords ?? options.maxWords,
        wordHighlight: track.wordHighlight ?? options.wordHighlight,
        timeOffset: track.timeOffset ?? options.timeOffset,
      },
    }),
  }];
}

/** The tracks of `textTracks`. `asset`: the Cloudinary asset, `undefined` for a raw URL. `query`: the source's query parameters. */
export function textTrackSpecs(textTracks: TextTracks | undefined, asset: AssetTarget | undefined, query: QueryParams): TextTrackSpec[] {
  const { options = {}, ...tracks } = textTracks ?? {};
  // v4 took one track or a list under each key
  return Object.entries(tracks).flatMap(([kind, value]) =>
    kind === 'captions' || kind === 'subtitles'
      ? ([value].flat().filter(Boolean) as TextTrack[]).flatMap((track) => toSpec(kind, track, options, asset, query))
      : []);
}
