/**
 * The URL shapes of the video service (`contracts/video-service.md`), used by `video-service.ts`.
 * A file of its own, without the built-in profiles: the lazy poster module needs `posterUrl` only.
 */
import type { CloudConfig } from './options/types.js';
import { deliveryPrefix } from './url/cloud.js';
import { utf8ToBase64 } from './utf8-base64.js';
import type { AssetTarget, QueryParams } from './video-service.js';

export const servicePrefix = (cloud: CloudConfig): string => `${deliveryPrefix(cloud)}/_applet_/video_service`;

// `{prefix}/{resource}/{type}/{lang/}{base64 public ID}` (v4 `utf8ToBase64`: standard alphabet, not URL-safe).
export const assetPath = (resource: string, { cloud, type, publicId }: AssetTarget, language?: string): string =>
  `${servicePrefix(cloud)}/${resource}/${type}/${language ? `${language}/` : ''}${utf8ToBase64(publicId)}`;

export const withQuery = (url: string, query: QueryParams): string => {
  const search = new URLSearchParams(query).toString();
  return search ? `${url}?${search}` : url;
};

/** The saved poster, or the default still. `tx` (a transformation string) travels in `query` when set. */
export function posterUrl(target: AssetTarget, query: QueryParams): string {
  return withQuery(`${assetPath('elements', target)}/poster`, query);
}
