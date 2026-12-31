// Kept apart from `build-source.ts`, without renditions or tracks: the lazy poster module
// (`esm/poster.js`) imports this file and `poster.ts` only.
import { cleanOptions, resolveCloudConfig, type NormalizedOptions, type RawOptions } from '../options/normalize.js';
import type { CloudConfig, PosterOptions, SourceOptions, Transformation, TransformationStep } from '../options/types.js';
import { isRawUrl, queryParamsOf, type MediaAsset } from '../url/media-url.js';
import type { QueryParams } from '../video-service.js';
import { VIDEO_EXTENSIONS, transformationValue } from './codecs.js';
import type { SourceKind } from './types.js';

/** Facts about the page that the URLs depend on; inputs, so the core stays pure. */
export interface Display {
  /** Player width in CSS pixels; unset before it is measured. */
  readonly width?: number;
  /** `devicePixelRatio`. */
  readonly dpr?: number;
  /** The display supports HDR (`(dynamic-range: high)`). */
  readonly hdr?: boolean;
}

/** The options of one source with the player's merged in (`mergeSource`), and its delivery settings. */
export interface MergedSource {
  readonly options: SourceOptions;
  readonly cloud: CloudConfig;
}

/** What every URL of a source starts from (`sourceAsset`). */
export interface SourceAsset {
  readonly kind: SourceKind;
  readonly raw: boolean;
  /** The public ID without its extension; unset for a raw URL. */
  readonly id: string | undefined;
  readonly asset: Omit<MediaAsset, 'publicId'> & { readonly publicId?: string };
  readonly live: boolean;
  readonly query: QueryParams;
}

const VIDEO_EXTENSION = new RegExp(`\\.(${VIDEO_EXTENSIONS.join('|')})$`);
const AUDIO_EXTENSION = /\.(mp3|ogg|wav|mp4)$/;
/** Widths `breakpoints` rounds up to (v4 `RENDITIONS`). */
const BREAKPOINT_WIDTHS = [640, 848, 1280, 1920, 2560, 3840];
const DEFAULT_DPR = 2;

/** The kind, asset and query parameters of a source, from its own options over `cloud`. */
export function sourceAsset(options: SourceOptions, cloud: CloudConfig): SourceAsset {
  const { publicId = '', type = 'upload', resourceType = 'video', sourceTypes = ['auto'] } = options;
  const raw = isRawUrl(publicId);
  const kind: SourceKind = raw ? 'raw-url' : sourceTypes.includes('audio') ? 'audio' : 'video';
  const id = raw ? undefined : publicId.replace(kind === 'audio' ? AUDIO_EXTENSION : VIDEO_EXTENSION, '');
  const query = Object.freeze(queryParamsOf(options.queryParams));
  return { kind, raw, id, asset: { cloud, publicId: id, resourceType, type }, live: type === 'live', query };
}

const isStep = (value: Transformation | undefined): value is TransformationStep =>
  typeof value === 'object' && !Array.isArray(value);
const stepsOf = (value: Transformation): Array<TransformationStep | string> => (Array.isArray(value) ? value : [value]);
const isEmpty = (value: Transformation | undefined): boolean =>
  value === undefined || (typeof value === 'object' && Object.keys(value).length === 0);

/** A named transformation as a step (v4): it takes the other keys of that step, and the player's `f_auto:video` stays apart. */
const namedStep = (value: Transformation | undefined): Transformation | undefined =>
  (typeof value === 'string' && value ? { transformation: value } : value);

/** `over` on top of `base`: one step when both are one step (v4 `mergeTransformations`), else a chain. */
function mergeTransformation(base: Transformation | undefined, over: Transformation | undefined): Transformation | undefined {
  if (isEmpty(base)) return over;
  if (isEmpty(over)) return base;
  if (isStep(base) && isStep(over)) return { ...base, ...over };
  return [...stepsOf(base as Transformation), ...stepsOf(over as Transformation)];
}

// The `breakpoints`, `aspectRatio` and `cropMode` step (v4 `normalizeAspectCrop`).
function sizingStep(options: SourceOptions, display: Display, dpr: number): TransformationStep | undefined {
  const step: TransformationStep = {};
  if (options.breakpoints && display.width) {
    const required = display.width * dpr;
    step.width = BREAKPOINT_WIDTHS.find((width) => width >= required) ?? BREAKPOINT_WIDTHS.at(-1);
    if (!transformationValue(options.transformation, 'crop')) step.crop = 'limit';
  }
  if (options.aspectRatio) step.aspect_ratio = options.aspectRatio;
  if (options.cropMode === 'smart') Object.assign(step, { crop: 'fill', gravity: 'auto' });
  else if (options.cropMode) step.crop = options.cropMode;
  if (options.cropMode === 'pad' && options.cropPadColor) step.background = options.cropPadColor;
  return Object.keys(step).length > 0 ? step : undefined;
}

// Keys that a still image cannot take (v4 `omitVideoOnlyTransformations`); a poster keeps `f_auto`.
const VIDEO_ONLY_KEYS = ['streaming_profile', 'video_codec'];
const imageSafeStep = ({ transformation, ...step }: TransformationStep, keepAutoFormat: boolean): TransformationStep => {
  const nested = imageSafe(transformation as Transformation | undefined, keepAutoFormat);
  return Object.fromEntries(Object.entries({ ...(nested && { transformation: nested }), ...step }).filter(([key, value]) =>
    !VIDEO_ONLY_KEYS.includes(key) && !((key === 'fetch_format' || key === 'format') && !(keepAutoFormat && value === 'auto'))));
};

/** The transformation without what a still image cannot take. Named transformations are left out: their content is not known here. */
export function imageSafe(transformation: Transformation | undefined, keepAutoFormat: boolean): Transformation | undefined {
  if (transformation === undefined || typeof transformation === 'string') return undefined;
  if (!Array.isArray(transformation)) return imageSafeStep(transformation, keepAutoFormat);
  const steps = transformation.flatMap((step) => (typeof step === 'string' ? [] : [imageSafeStep(step, keepAutoFormat)]))
    .filter((step) => Object.keys(step).length > 0);
  return steps.length > 0 ? steps : undefined;
}

const snakeCaseStep = (step: Record<string, unknown>): Record<string, unknown> =>
  Object.fromEntries(Object.entries(step).map(([key, value]) => [key.replace(/[A-Z]/g, (letter) => `_${letter.toLowerCase()}`), value]));

/** v4 took camelCase keys in the poster transformation (`startOffset`); the serializer reads snake_case only. */
function snakeCaseKeys(transformation: Transformation | undefined): Transformation | undefined {
  if (Array.isArray(transformation)) return transformation.map((step) => (typeof step === 'string' ? step : snakeCaseStep(step)));
  return isStep(transformation) ? snakeCaseStep(transformation) : transformation;
}

/**
 * The poster transformation (v4 `posterOptionsForCurrent`): `posterOptions.transformation`
 * (`c_scale` with a size), the player width rounded up to 100 px when the video has no width,
 * then the video's image-safe transformation.
 */
function posterTransformation(posterOptions: PosterOptions, video: Transformation | undefined, display: Display, dpr: number): Transformation | undefined {
  let poster = snakeCaseKeys(posterOptions.transformation);
  if (isStep(poster) && (poster.width || poster.height) && !poster.crop) poster = { ...poster, crop: 'scale' };
  if (!transformationValue(video, 'width') && display.width) {
    const width = 100 * Math.ceil((display.width * dpr) / 100);
    poster = mergeTransformation(poster, { width, ...(!transformationValue(poster, 'crop') && { crop: 'limit' }) });
  }
  const safe = imageSafe(video, true);
  // A chain runs before the poster's own step (v4): its layers and effects apply at the size of the video
  poster = Array.isArray(safe) && isStep(poster) ? [...safe, poster] : mergeTransformation(poster, safe);
  if (isStep(poster) && poster.aspect_ratio) {
    const { height: _height, ...rest } = poster;
    poster = rest;
  }
  return poster;
}

/** The options of one source: the player's, with the source's own (cleaned: `cleanOptions`) over them. */
export function mergeOptions(own: SourceOptions, { cloud: _cloud, ...player }: NormalizedOptions): SourceOptions {
  return { ...player, ...own };
}

/**
 * The one place where player options and source options merge (data-model §3). Pure: the result
 * depends only on the inputs, and nothing is shared with another call (FR-009). Adds, as the v4
 * player did: the player's transformation, `breakpoints`, `aspectRatio`/`cropMode`, the poster
 * transformation, `_s=vp` with `allowUsageReport`, and the saved poster by default (FR-038).
 */
export function mergeSource(options: SourceOptions, player: NormalizedOptions, display: Display = {}): MergedSource {
  const own = cleanOptions(options as RawOptions) as SourceOptions;
  const merged = mergeOptions(own, player);
  const cloud = resolveCloudConfig(own, player.cloud);
  const dpr = Math.min(merged.maxDpr ?? DEFAULT_DPR, display.dpr ?? DEFAULT_DPR, DEFAULT_DPR);
  const transformation = mergeTransformation(namedStep(player.transformation),
    mergeTransformation(namedStep(own.transformation), sizingStep({ ...merged, transformation: own.transformation }, display, dpr)));
  const posterOptions = { ...merged.posterOptions, transformation: posterTransformation(merged.posterOptions ?? {}, transformation, display, dpr) };
  // FR-038: a video asset gets its saved poster; a live stream has none (v4)
  const savedPoster = merged.poster === undefined && (merged.resourceType ?? 'video') === 'video'
    && merged.type !== 'live' && !isRawUrl(merged.publicId ?? '');
  return {
    options: {
      ...merged,
      transformation,
      posterOptions,
      poster: savedPoster ? true : merged.poster,
      queryParams: { ...merged.queryParams, ...(merged.allowUsageReport && { _s: 'vp' }) },
    },
    cloud,
  };
}
