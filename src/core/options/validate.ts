import { OPTION_CHANGES, SECRETS } from './renames.js';
import type { InternalOptions, PlayerOptions } from './types.js';

/**
 * The debug report (FR-008): one message per unknown, removed or invalid option.
 * Load this module only in debug mode; normalization does not need it.
 */

/** A value check (the v4 validator primitives), and what it accepts, for the invalid-value message. */
export type Check = ((value: unknown) => boolean) & { readonly accepts: string };
/** A check, checks per key of an object value, or both: the checks per key for an object, else the check. */
export type Spec = Check | Table | readonly [Check, Table];
type Table = { readonly [key: string]: Spec };

const check = <T extends (value: unknown) => boolean>(accepts: string, test: T): T & { readonly accepts: string } =>
  Object.assign(test, { accepts });
/** "a, b or c" */
const list = (items: string[]): string => items.length > 1 ? `${items.slice(0, -1).join(', ')} or ${items.at(-1)}` : items.join('');

export const isNumber: Check = check('a number', (value) => typeof value === 'number' && !Number.isNaN(value));
export const isString: Check = check('a string', (value) => typeof value === 'string');
export const isBoolean: Check = check('a boolean', (value) => typeof value === 'boolean');
export const isFunction: Check = check('a function', (value) => typeof value === 'function');
export const isPlainObject: Check = check('an object', (value) =>
  typeof value === 'object' && value !== null && Object.getPrototypeOf(value) === Object.prototype);
export const isArrayOfStrings: Check = check('an array of strings', (value) => Array.isArray(value) && value.every(isString));
export const isArrayOfNumbers: Check = check('an array of numbers', (value) => Array.isArray(value) && value.every(isNumber));
export const isArrayOfObjects = (spec: Spec): Check =>
  check('an array of objects', (value) =>
    Array.isArray(value) && value.every((item) => isPlainObject(item) && invalidPaths(item, spec).length === 0));
export const or = (...checks: Check[]): Check =>
  check(list(checks.map(({ accepts }) => accepts)), (value) => checks.some((test) => test(value)));
export const oneOf = (...values: unknown[]): Check =>
  check(list(values.map((value) => JSON.stringify(value))), (value) => values.includes(value));
export const isHttpUrl: ((value: unknown) => value is string) & { readonly accepts: string } = check('an http or https URL', (value: unknown): value is string =>
  isString(value) && /^https?:\/\//i.test(value as string));
const isTransformation = check('a transformation (a string, an object or an array of them)', (value) =>
  isString(value) || isPlainObject(value) || (Array.isArray(value) && value.every((step) => isString(step) || isPlainObject(step))));

const specFor = (value: unknown, spec: Spec): Check | Table =>
  Array.isArray(spec) ? (isPlainObject(value) ? spec[1] : spec[0]) : (spec as Check | Table);

/** Paths of the invalid values in `value` (the v4 `isValidConfig`, which returned `paths.length === 0`). */
export function invalidPaths(value: unknown, given: Spec, path = ''): string[] {
  const spec = specFor(value, given);
  if (typeof spec === 'function') return spec(value) ? [] : [path];
  if (!isPlainObject(value)) return [path];
  const object = value as Record<string, unknown>;
  return Object.keys(spec).flatMap((key) =>
    object[key] === undefined ? [] : invalidPaths(object[key], spec[key] as Spec, path ? `${path}.${key}` : key),
  );
}

/** Paths of the keys in `value` that a table of `spec` does not know: v5 ignores them (v4 `controlBar.volumePanel`). */
export function unknownPaths(value: unknown, given: Spec, path = ''): string[] {
  const spec = specFor(value, given);
  if (typeof spec === 'function' || !isPlainObject(value)) return [];
  const object = value as Record<string, unknown>;
  return Object.keys(object).flatMap((key) => {
    const at = path ? `${path}.${key}` : key;
    return key in spec ? unknownPaths(object[key], spec[key] as Spec, at) : [at];
  });
}

const textTrack: Spec = {
  label: isString,
  language: isString,
  default: isBoolean,
  url: isString,
  maxWords: isNumber,
  wordHighlight: isBoolean,
  timeOffset: isNumber,
};
// A source object (`source`, `videoSources`, `recommendations`) is checked with the same table.
const source = check('an object of source options', (value) => isPlainObject(value) && invalidPaths(value, OPTION_SPECS).length === 0);
const isArrayOfSources = check('an array of objects of source options', (value) => Array.isArray(value) && value.every(source));

/** One check per option; `tsc` fails when an option of `types.ts` has none, or one is extra. */
const OPTION_SPECS: Readonly<Record<keyof PlayerOptions, Spec>> = {
  cloudName: isString,
  cloud_name: isString,
  secure: isBoolean,
  privateCdn: isBoolean,
  private_cdn: isBoolean,
  secureDistribution: isString,
  secure_distribution: isString,
  cname: isString,
  cdnSubdomain: isBoolean,
  cdn_subdomain: isBoolean,
  secureCdnSubdomain: isBoolean,
  secure_cdn_subdomain: isBoolean,
  useRootPath: isBoolean,
  use_root_path: isBoolean,
  urlSuffix: isString,
  url_suffix: isString,
  shorten: isBoolean,
  publicId: isString,
  source,
  cloudinaryConfig: isPlainObject,
  type: isString,
  resourceType: isString,
  transformation: isTransformation,
  sourceTransformation: isPlainObject,
  rawTransformation: isString,
  sourceTypes: isArrayOfStrings,
  breakpoints: isBoolean,
  maxDpr: isNumber,
  aspectRatio: isString,
  cropMode: oneOf('fill', 'pad', 'smart'),
  cropPadColor: isString,
  hdr: isBoolean,
  poster: or(isString, isBoolean, isPlainObject),
  posterOptions: { publicId: isString, transformation: isTransformation, posterColor: isString },
  textTracks: {
    options: {
      theme: isString,
      fontFace: isString,
      fontSize: isString,
      gravity: oneOf('top', 'right', 'bottom', 'left', 'center', 'top-right', 'bottom-right', 'bottom-left', 'top-left'),
      box: { x: isString, y: isString, width: isString, height: isString },
      style: isPlainObject,
      wordHighlight: isBoolean,
      wordHighlightStyle: isPlainObject,
      maxWords: isNumber,
      timeOffset: isNumber,
    },
    captions: textTrack,
    subtitles: isArrayOfObjects(textTrack),
  },
  chapters: or(isBoolean, isString, isPlainObject),
  title: or(isString, isBoolean),
  description: or(isString, isBoolean),
  info: { title: isString, subtitle: isString, description: isString },
  download: isBoolean,
  recommendations: or(isFunction, isArrayOfSources),
  autoShowRecommendations: isBoolean,
  videoSources: isArrayOfSources,
  queryParams: isPlainObject,
  withCredentials: isBoolean,
  adaptiveStreaming: { strategy: oneOf('fastStart', 'balanced', 'highQuality') },
  allowUsageReport: isBoolean,
  autoplay: isBoolean,
  autoplayMode: oneOf('always', 'on-scroll', 'never'),
  muted: isBoolean,
  loop: isBoolean,
  controls: isBoolean,
  playsinline: isBoolean,
  preload: oneOf('auto', 'metadata', 'none'),
  fluid: isBoolean,
  width: isNumber,
  height: isNumber,
  bigPlayButton: or(isBoolean, oneOf('init')),
  playbackRates: isArrayOfNumbers,
  skin: oneOf('dark', 'light'),
  colors: { base: isString, accent: isString, text: isString },
  fontFace: isString,
  showLogo: isBoolean,
  logoImageUrl: isHttpUrl,
  logoOnclickUrl: isHttpUrl,
  showJumpControls: isBoolean,
  seekOnDoubleTap: oneOf('touch', 'all', false),
  pictureInPictureToggle: isBoolean,
  controlBar: [or(isBoolean, isPlainObject), { fullscreenToggle: isBoolean }],
  chaptersButton: isBoolean,
  seekThumbnails: isBoolean,
  aiHighlightsGraph: isBoolean,
  hideContextMenu: isBoolean,
  floatingWhenNotVisible: oneOf('left', 'right', 'none'),
  playlistWidget: {
    show: isBoolean,
    direction: oneOf('horizontal', 'vertical'),
    total: isNumber,
    selector: isString,
  },
  ads: {
    adTagUrl: isString,
    showCountdown: isBoolean,
    adLabel: isString,
    locale: isString,
    prerollTimeout: isNumber,
    postrollTimeout: isNumber,
    adsInPlaylist: oneOf('first-video', 'every-video'),
  },
  analytics: isBoolean,
  cloudinaryAnalytics: or(isBoolean, isPlainObject),
  playedEventPercents: isArrayOfNumbers,
  playedEventTimes: isArrayOfNumbers,
  profile: isString,
  videoConfig: isBoolean,
  lazy: or(isBoolean, check('an object ({ loadOnScroll, label })', (value) => isPlainObject(value) && invalidPaths(value, { loadOnScroll: isBoolean, label: isString }).length === 0)),
  schedule: { weekly: isArrayOfObjects({ day: isString, start: isString, duration: isNumber }) },
  debug: isBoolean,
  maxTries: isNumber,
  videoTimeout: isNumber,
  fetchErrorUsingGet: isBoolean,
};

const INTERNAL: Readonly<Record<keyof InternalOptions, true>> = { _internalAnalyticsMetadata: true };

/**
 * The debug messages for the layers of raw options (the attributes, then the options), each in key order, then the
 * messages for the layers together. Secrets warn elsewhere, in every mode.
 */
export function debugReport(...layers: Array<Record<string, unknown>>): string[] {
  const messages = layers.flatMap(layerReport);
  // A `width` attribute and a `height` option size the box together
  const all = Object.assign({}, ...layers) as Record<string, unknown>;
  if ('height' in all && !('width' in all)) messages.push('Option "height" has no effect without "width".');
  return messages;
}

function layerReport(raw: Record<string, unknown>): string[] {
  const messages: string[] = [];
  for (const [key, value] of Object.entries(raw)) {
    if (SECRETS.includes(key) || key in INTERNAL) continue;
    const change = OPTION_CHANGES[key];
    if (change?.note) {
      messages.push(
        change.to
          ? `Option "${key}" is renamed to "${change.to}": ${change.note}`
          : `Option "${key}" is removed: ${change.note}`,
      );
    }
    const name = change ? change.to : key;
    if (!name) {
      if (!change?.note) messages.push(`Unknown option "${key}": it is ignored.`);
      continue;
    }
    const spec = OPTION_SPECS[name as keyof PlayerOptions];
    if (!spec) {
      messages.push(`Unknown option "${key}": it is ignored.`);
      continue;
    }
    for (const path of unknownPaths(value, spec, key)) messages.push(`Unknown option "${path}": it is ignored.`);
    for (const path of invalidPaths(value, spec, key)) {
      messages.push(`Option "${path}" has an invalid value: ${JSON.stringify(valueAt(raw, path))}. Use ${acceptsAt(specFor(value, spec), path)}.`);
    }
  }
  return messages;
}

/** What the check at `path` (below the option's own key) accepts; a table takes an object. */
const acceptsAt = (spec: Spec, path: string): string => {
  const at = path.split('.').slice(1).reduce<Spec>((table, key) => (table as Record<string, Spec>)[key] as Spec, spec);
  return typeof at === 'function' ? at.accepts : 'an object';
};

const valueAt = (object: unknown, path: string): unknown =>
  path.split('.').reduce<unknown>((value, key) => (value as Record<string, unknown> | undefined)?.[key], object);
