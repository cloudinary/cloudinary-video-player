import type { Transformation, TransformationStep } from '../options/types.js';
import { mediaUrl } from '../url/media-url.js';
import { transformationString } from '../url/transformation.js';
import type { Source } from './types.js';

// The download sets these itself (v4 share plugin)
const OWN_KEYS = new Set(['format', 'video_codec', 'streaming_profile']);
// An HLS or DASH source downloads as one file at most this many pixels wide and high (v4)
const ADAPTIVE_LIMIT = 1920;

const strip = (value: unknown): unknown => {
  if (Array.isArray(value)) return value.map(strip);
  if (typeof value !== 'object' || value === null) return value;
  return Object.fromEntries(Object.entries(value).filter(([key]) => !OWN_KEYS.has(key)).map(([key, inner]) => [key, strip(inner)]));
};

const isAdaptive = ({ renditions }: Source): boolean => /^(hls|dash)\b/.test(renditions[0]?.sourceType ?? '');

/**
 * The file to download for `source` (v4 share plugin): its transformation without format and codec keys, as an H.264
 * MP4 (an MP3 for audio) that the browser saves under the last part of the public ID. `null` for a raw URL and a live
 * stream, which have no file to download.
 */
export function downloadUrl(source: Source): string | null {
  const { publicId, kind, type, cloud, queryParams } = source;
  if (publicId === undefined || type === 'live') return null;
  const audio = kind === 'audio';
  const step: TransformationStep = {
    ...(!audio && { video_codec: 'h264' }),
    flags: `streaming_attachment:${publicId.split('/').pop()}`,
    ...(isAdaptive(source) && { crop: 'limit', width: ADAPTIVE_LIMIT, height: ADAPTIVE_LIMIT }),
  };
  const own = source.transformation === undefined ? undefined : (strip(source.transformation) as Transformation);
  // One step with the source's, as v4; after a chain or a named transformation
  const transformation: Transformation =
    own === undefined ? step : typeof own === 'object' && !Array.isArray(own) ? { ...own, ...step } : [...(Array.isArray(own) ? own : [own]), step];
  return mediaUrl({ cloud, publicId, resourceType: 'video', type }, { transformation: transformationString(transformation), format: audio ? 'mp3' : 'mp4', query: queryParams });
}
