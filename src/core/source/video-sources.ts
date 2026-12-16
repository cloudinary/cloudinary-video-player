import type { SourceOptions, VideoSourceItem } from '../options/types.js';

/** The `videoSources` items that can load (v4): the ones with a public ID or a URL. */
export const videoSourceItems = (list: readonly VideoSourceItem[] = []): VideoSourceItem[] =>
  list.filter(({ publicId }) => typeof publicId === 'string' && publicId !== '');

/**
 * The `source()` arguments that load `item` (v4): its public ID, and its options without the label, with the list,
 * so that the next source has the switcher too.
 */
export function itemSource(item: VideoSourceItem, list: readonly VideoSourceItem[]): [publicId: string, options: SourceOptions] {
  const { publicId, label: _label, ...own } = item;
  return [publicId as string, { ...own, videoSources: [...list] }];
}
