import type { NormalizedOptions } from '../options/normalize.js';
import type { CloudConfig, SourceOptions } from '../options/types.js';
import { mediaUrl } from '../url/media-url.js';
import { transformationString } from '../url/transformation.js';
import { chaptersSpec } from '../tracks/chapters.js';
import { textTrackSpecs } from '../tracks/text-tracks.js';
import { transformationValue } from './codecs.js';
import { imageSafe, mergeSource, sourceAsset, type Display } from './merge.js';
import { sourcePoster } from './poster.js';
import { rawUrlRenditions, renditions } from './renditions.js';
import type { Source } from './types.js';
import { videoSourceItems } from './video-sources.js';

export { mergeOptions, type Display } from './merge.js';

const freezeAll = <T extends object>(items: T[]): readonly T[] => Object.freeze(items.map((item) => Object.freeze(item)));

/**
 * One source's media from its own options, as v4 `VideoSource`: renditions and poster, over `cloud`
 * (resolved delivery settings). No player defaults and no `_s=vp`: `buildSource` adds them.
 */
export function resolveSource(options: SourceOptions, cloud: CloudConfig, display: Display = {}): Source {
  const { sourceTypes = ['auto'], transformation, recommendations } = options;
  const { kind, raw, id, asset, live, query: queryParams } = sourceAsset(options, cloud);
  const { type, resourceType } = asset;
  const publicId = options.publicId ?? '';
  // The video service serves a Cloudinary asset only
  const target = id === undefined ? undefined : { ...asset, publicId: id };
  const chapters = chaptersSpec(options.chapters, target, queryParams);
  const sources = id === undefined
    ? rawUrlRenditions(publicId, sourceTypes)
    : renditions({
      asset: { ...asset, publicId: id },
      transformation,
      sourceTransformation: options.sourceTransformation,
      rawTransformation: options.rawTransformation,
      sourceTypes: kind === 'audio' ? ['audio'] : sourceTypes,
      hdr: options.hdr === true && display.hdr === true,
      live,
      urlSuffix: cloud.urlSuffix,
      query: queryParams,
    });
  const poster = sourcePoster({ options, cloud });
  const switcher = videoSourceItems(options.videoSources);
  return Object.freeze({
    kind,
    ...(raw ? { url: publicId } : { publicId: id }),
    type,
    resourceType,
    cloud,
    transformation: transformation === undefined ? undefined : structuredClone(transformation),
    renditions: freezeAll(sources),
    poster: poster && Object.freeze(poster),
    withCredentials: options.withCredentials === true,
    queryParams,
    textTracks: freezeAll(textTrackSpecs(options.textTracks, target, queryParams)),
    textTrackOptions: Object.freeze(structuredClone(options.textTracks?.options ?? {})),
    chapters: chapters && Object.freeze('starts' in chapters ? { starts: freezeAll([...chapters.starts]) } : chapters),
    ...sourceText(options, raw),
    features: Object.freeze({
      download: options.download === true,
      // Copies: the integrator's items stay as they are
      videoSources: Object.freeze({ items: freezeAll(switcher.map((item) => ({ ...item }))), current: switcher.findIndex((item) => item.publicId === publicId) }),
      // The array copied, the items as given: an item can hold a function (its own `recommendations`)
      ...(options.autoShowRecommendations && recommendations && { recommendations: Array.isArray(recommendations) ? Object.freeze([...recommendations]) : recommendations }),
    }),
  });
}

// v4 `info()`: a string `title` or `description` wins over `info`; `true` shows nothing until the metadata loads.
const text = (value: string | boolean | undefined, fallback = ''): string => (value === true ? '' : value || fallback);

function sourceText({ title, description, info = {} }: SourceOptions, raw: boolean): Pick<Source, 'info' | 'infoFromMetadata'> {
  const subtitle = text(description, info.subtitle);
  return {
    info: Object.freeze({ title: text(title, info.title), subtitle, description: subtitle }),
    infoFromMetadata: Object.freeze({ title: !raw && title === true, description: !raw && description === true }),
  };
}

/** A source from its options over the player's (`mergeSource`): renditions, poster, tracks and features. */
export function buildSource(options: SourceOptions, player: NormalizedOptions, display: Display = {}): Source {
  const { options: merged, cloud } = mergeSource(options, player, display);
  return resolveSource(merged, cloud, display);
}

/**
 * The seek-thumbnail sprite (VTT) of a video source, as v4: the image-safe transformation, then
 * `fl_sprite` in its own step. `null` for audio, a live stream or a raw URL.
 */
export function thumbnailSpriteUrl(source: Source): string | null {
  const { kind, publicId, type } = source;
  if (kind !== 'video' || publicId === undefined || type === 'live') return null;
  const safe = imageSafe(source.transformation, false);
  const transformation = [safe && transformationString(safe), 'fl_sprite'].filter(Boolean).join('/');
  return mediaUrl({ ...source, publicId: `${publicId}.vtt` }, { transformation, query: source.queryParams });
}

// The trim of the video, which the graph follows
const TRIM_KEYS = ['start_offset', 'end_offset', 'duration'] as const;

/**
 * The AI highlights graph data (JSON) of a video source, as v4: the trim of the transformation with
 * `e_preview` and `fl_getinfo`. `null` for audio or a raw URL.
 */
export function highlightsGraphUrl(source: Source): string | null {
  const { kind, publicId } = source;
  if (kind !== 'video' || publicId === undefined) return null;
  const trim = Object.fromEntries(TRIM_KEYS.map((key) => [key, transformationValue(source.transformation, key)]).filter(([, value]) => value !== undefined));
  const transformation = transformationString({ ...trim, effect: 'preview', flags: ['getinfo'] });
  return mediaUrl({ ...source, publicId }, { transformation, query: source.queryParams });
}
