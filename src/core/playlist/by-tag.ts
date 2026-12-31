/**
 * Playlists by tag (v4 `sourcesByTag`): the Cloudinary client-side list of the videos with a tag, and the playlist
 * items made from it. The cloud must allow the "Resource list" delivery type.
 */
import type { CloudConfig } from '../options/types.js';
import { mediaUrl } from '../url/media-url.js';
import type { ByTagOptions, ListResource, PlaylistItem } from './types.js';

/** The list URL of the videos with `tag`: `{prefix}/video/list/{tag}.json`. */
export function listUrl(tag: string, cloud: CloudConfig): string {
  return mediaUrl({ cloud, publicId: tag, resourceType: 'video', type: 'list' }, { format: 'json' });
}

// v4 made every key camelCase (lodash) and these two dates `Date` objects
const DATE_KEYS = new Set(['created_at', 'updated_at']);
const camelCase = (key: string): string => key.replace(/[-_\s]+(.)?/g, (_, next = '') => next.toUpperCase()).replace(/^[A-Z]/, (first) => first.toLowerCase());

function normalize(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(normalize);
  if (value === null || typeof value !== 'object') return value;
  return Object.fromEntries(
    Object.entries(value).map(([key, entry]) => [camelCase(key), DATE_KEYS.has(key) ? new Date(entry as string) : normalize(entry)]),
  );
}

/**
 * The playlist items of a list response, in list order or by `sorter`: `{ info, ...sourceParams, publicId }`, where
 * `info` is the contextual metadata of the resource (v4).
 */
export function itemsFromList(list: unknown, { sorter, sourceParams = {} }: ByTagOptions = {}): PlaylistItem[] {
  const resources = normalize((list as { resources?: unknown[] }).resources ?? []) as ListResource[];
  if (sorter) resources.sort(sorter);
  return resources.map((resource) => {
    const params = typeof sourceParams === 'function' ? sourceParams(resource) : sourceParams;
    return { info: resource.context?.custom ?? {}, ...params, publicId: resource.publicId };
  });
}
