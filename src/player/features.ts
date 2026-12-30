import type { NormalizedOptions } from '../core/options/normalize.js';
import { highlightsGraphUrl, thumbnailSpriteUrl } from '../core/source/build-source.js';
import { downloadUrl } from '../core/source/download.js';
import type { Source } from '../core/source/types.js';
import type { FeatureModule } from './context.js';

/** The module of a feature when the options turn it on and the source needs it, else `undefined`. */
export type FeatureLoader = (options: NormalizedOptions, source: Source) => Promise<FeatureModule> | undefined;

/** `controlBar: false`: a feature that only adds to the control bar does not load. */
const hasBar = ({ controlBar }: NormalizedOptions): boolean => controlBar !== false;

/**
 * Optional features (FR-022): each loads as its own chunk with the first source that needs it, and
 * only then. Keyed by feature name.
 */
export const FEATURES: Readonly<Record<string, FeatureLoader>> = {
  // On by default (DEFAULTS); only HLS and DASH have renditions and audio tracks to choose from
  adaptiveStreaming: (options, source) =>
    options.adaptiveStreaming && source.renditions.some((rendition) => rendition.engine !== 'native') ? import('../features/adaptive/index.js') : undefined,
  // The title bar, when the source has a title or a subtitle, or reads one from the asset metadata
  title: (_, { info, infoFromMetadata }) =>
    info.title || info.subtitle || infoFromMetadata.title || infoFromMetadata.description ? import('../features/title/index.js') : undefined,
  // The `textTracks` files of the source, and the subtitles an HLS manifest can list
  captions: (_, { textTracks, renditions }) =>
    textTracks.length || renditions.some(({ engine }) => engine === 'hls') ? import('../features/captions/index.js') : undefined,
  // `videoSources` of the source (v4: no button without a list)
  sourceSwitcher: (options, source) => (hasBar(options) && source.features.videoSources.items.length ? import('../features/source-switcher/index.js') : undefined),
  // `chapters` of the source (the menu with `chaptersButton`)
  chapters: (_, { chapters }) => (chapters ? import('../features/chapters/index.js') : undefined),
  // On by default (v4): the Cloudinary sprite of a video asset (none for audio, live and raw URLs)
  thumbnails: (options, source) => (hasBar(options) && options.seekThumbnails && thumbnailSpriteUrl(source) ? import('../features/thumbnails/index.js') : undefined),
  // Off by default (v4): the video service graph of a video asset (none for audio and raw URLs)
  highlightsGraph: (options, source) =>
    hasBar(options) && options.aiHighlightsGraph && highlightsGraphUrl(source) ? import('../features/highlights-graph/index.js') : undefined,
  // Off by default (v4); a Cloudinary asset only (no file for a raw URL or a live stream)
  download: (options, source) => (hasBar(options) && source.features.download && downloadUrl(source) ? import('../features/download/index.js') : undefined),
  // `recommendations` with `autoShowRecommendations` (v4): the end screen
  recommendations: (_, source) => (source.features.recommendations ? import('../features/recommendations/index.js') : undefined),
  // v4: no speed button unless the integrator lists the rates
  playbackRates: (options) => (hasBar(options) && options.playbackRates?.length ? import('../features/playback-rates/index.js') : undefined),
  // On by default (v4); appended, so it stays last in the control bar
  logo: (options) => (hasBar(options) && options.showLogo ? import('../features/logo/index.js') : undefined),
  // On by default (v4): a view per source of a cloud (none without a cloud name)
  cloudinaryAnalytics: (options, { cloud }) =>
    options.cloudinaryAnalytics && cloud.cloudName ? import('../features/cloudinary-analytics/index.js') : undefined,
  // Google Analytics, opt-in (v4): the page loads `gtag`
  analytics: (options) => (options.analytics ? import('../features/analytics-ga/index.js') : undefined),
  // `floatingWhenNotVisible: 'left' | 'right'` (v4)
  floating: (options) => (options.floatingWhenNotVisible === 'none' ? undefined : import('../features/floating/index.js')),
  // `autoplayMode: 'on-scroll'` (v4)
  autoplayOnScroll: (options) => (options.autoplayMode === 'on-scroll' ? import('../features/autoplay-on-scroll/index.js') : undefined),
  // On by default (v4); `hideContextMenu` keeps the browser menu
  contextMenu: (options) => (options.hideContextMenu ? undefined : import('../features/context-menu/index.js')),
};
