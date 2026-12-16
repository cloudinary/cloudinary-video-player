// The v4 ABR strategies (plugins/adaptive-streaming/abr-strategies.js), values unchanged. hls.js only:
// dash.js keeps its own defaults (S-5, log.md §8 #8).
import type { AdaptiveStreamingOptions } from './options/types.js';

export type Strategy = NonNullable<AdaptiveStreamingOptions['strategy']>;

/** hls.js settings, as `<hlsjs-video>` takes them in `source.engine.hlsJs`. */
export type HlsJsConfig = Readonly<Record<string, unknown>>;

const shared = {
  capLevelToPlayerSize: true,
  maxDevicePixelRatio: 2,
  abrEwmaDefaultEstimate: 4194304,
  abrEwmaDefaultEstimateMax: 4194304,
  enableWorker: false,
};

const STRATEGIES: Readonly<Record<Strategy, HlsJsConfig>> = {
  fastStart: { ...shared, ignoreDevicePixelRatio: true, startLevel: 0 },
  balanced: { ...shared, ignoreDevicePixelRatio: true },
  highQuality: { ...shared, ignoreDevicePixelRatio: false },
};

/** The hls.js settings of `strategy`. `hdr`: the display shows HDR, so hls.js prefers HDR renditions (v4). */
export const hlsJsConfig = (strategy: Strategy, hdr?: boolean): HlsJsConfig =>
  hdr ? { ...STRATEGIES[strategy], videoPreference: { preferHDR: true } } : STRATEGIES[strategy];

/**
 * `<hlsjs-video>` never caps a small player below 720p by default; v4 had no such floor. `270p`
 * lifts it for any real ladder (hlsjs-video.md, `minAutoResolution`).
 */
export const MIN_AUTO_RESOLUTION = '270p';
