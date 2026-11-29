// Adaptive streaming (T071): the Quality and Audio menus, the DASH audio tracks and `qualitychanged`.
// The layer gives hls.js the v4 ABR strategy (core/adaptive.ts). Rendition choice goes through the
// store only: a DASH pin made on the engine leaves "Auto" broken (S-5).
import type { VideoResolution } from '../../core/events.js';
import type { FeatureContext, Teardown } from '../../player/context.js';
import { bridgeDashAudio, type DashVideo } from './dash-audio.js';
import { addSettingsMenu } from './menu.js';

// `qualitychanged` (v4): the size of the rendition that plays, each time it changes
const watchQuality = ({ media, player: { store }, emit }: FeatureContext): (() => void) => {
  // Until this source has metadata, the store holds the previous source's rendition: the same
  // object until the media reloads, then a copy of it while the reload starts
  const stale = store.activeVideoRendition;
  let from: VideoResolution | null = null;
  return store.subscribe(() => {
    const active = store.activeVideoRendition;
    if (active === stale || media.readyState < HTMLMediaElement.HAVE_METADATA || !active?.width || !active.height) return;
    if (active.width === from?.width && active.height === from.height) return;
    const to = { width: active.width, height: active.height };
    emit('qualitychanged', { from, to });
    from = to;
  });
};

export function setup(context: FeatureContext): Teardown {
  const { media, player, source } = context;
  // Nothing to choose from in a progressive file
  if (source.renditions.every((rendition) => rendition.engine === 'native')) return;
  const bridged = new Set<Element>();
  const teardowns = [addSettingsMenu(player), watchQuality(context)];

  // Each <dash-video> of this source, once
  const bridge = (element: Element | null): void => {
    if (!element || element.localName !== 'dash-video' || bridged.has(element)) return;
    bridged.add(element);
    teardowns.push(bridgeDashAudio(element as DashVideo));
  };

  // The layer adds the engine element after this runs, mostly
  const observer = new MutationObserver((records) => {
    for (const { addedNodes } of records) for (const node of addedNodes) if (node instanceof Element) bridge(node);
  });
  observer.observe(player, { childList: true, subtree: true });
  bridge(media.parentElement);

  return () => {
    observer.disconnect();
    for (const teardown of teardowns) teardown();
  };
}
