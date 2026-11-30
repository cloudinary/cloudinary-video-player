// The narrow surface a feature gets (research.md R-03). Features import only core and this file.
import type { PlayerEventMap, PlayerEventName } from '../core/events.js';
import type { NormalizedOptions } from '../core/options/normalize.js';
import type { SourceOptions } from '../core/options/types.js';
import type { Source } from '../core/source/types.js';
import type { Emit } from '../shell/types.js';
import type { VideojsPlayer } from './element.js';

export type { VideojsPlayer } from './element.js';

/** What a feature gets for one source. */
export interface FeatureContext {
  readonly media: HTMLVideoElement;
  /** The root element (`el()`). */
  readonly root: HTMLElement;
  /** The Video.js 10 player element: state and actions through `player.store`, the public store API only. */
  readonly player: VideojsPlayer;
  readonly options: NormalizedOptions;
  readonly source: Source;
  /** Aborts on the next source change and on dispose. */
  readonly signal: AbortSignal;
  readonly emit: Emit;
  /**
   * Listens to a public event until the next source. `videoload` and `start` of this source come also when they fired
   * before the feature set up (its chunk can load after them).
   */
  readonly on: <K extends PlayerEventName>(type: K, handler: (eventData: PlayerEventMap[K]) => void) => void;
  /** Loads another source, as `player.source()` does; a playlist goes on. */
  readonly loadSource: (publicId: string, options: SourceOptions) => void;
}

/** What `setup` may return: a teardown, run before the next source and on dispose. */
export type Teardown = (() => void) | void;

/** A feature module (one lazy chunk): `setup` runs for each source. */
export interface FeatureModule {
  setup(ctx: FeatureContext): Teardown | Promise<Teardown>;
}

/** The CSS file of the chunk that holds `moduleUrl`: the JS file name with `.css` (`@tsdown/css` splitting, S-6). */
export const chunkCssUrl = (moduleUrl: string): string => moduleUrl.replace(/\.js(?=[?#]|$)/, '.css');

/** Adds a stylesheet once and settles when it loads. A feature calls it with `chunkCssUrl(import.meta.url)`. */
export function loadCss(href: string): Promise<void> {
  if (document.querySelector(`link[data-cld-css="${CSS.escape(href)}"]`)) return Promise.resolve();
  const link = Object.assign(document.createElement('link'), { rel: 'stylesheet', href });
  link.dataset.cldCss = href;
  const loaded = new Promise<void>((resolve, reject) => {
    link.onload = () => resolve();
    link.onerror = () => reject(new Error(`cloudinary: CSS did not load: ${href}`));
  });
  document.head.append(link);
  return loaded;
}
