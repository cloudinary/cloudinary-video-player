// Google Analytics (T110, v4 `analytics`): with `analytics: true`, the player sends its events to the page's `gtag`
// as v4 did: category "Video", the public ID (or the URL) as the label, and the current second as the value. The page
// loads `gtag` itself: the player never loads it (SC-013).
import { warn } from '../../core/log.js';
import type { FeatureContext, Teardown } from '../../player/context.js';

type Gtag = (command: 'event', action: string, params: Record<string, unknown>) => void;

interface Hit {
  readonly label?: string;
  readonly value?: number;
  readonly nonInteraction?: boolean;
}

// v4 `category`
const CATEGORY = 'Video';

// Players that set up once: "Player Load" (or the missing `gtag` message) goes once per player, as v4
const known = new WeakSet<Element>();

// Read at each event, as v4: the page can replace it
const gtagOf = (): Gtag | undefined => (window as Window & { gtag?: Gtag }).gtag;

export function setup({ media, root, player, source, signal, on }: FeatureContext): Teardown {
  const first = !known.has(player);
  known.add(player);
  if (typeof gtagOf() !== 'function') {
    if (first) warn('Google Analytics script (gtag) is missing.');
    return;
  }
  const label = source.publicId ?? source.url;
  const track = (action: string, hit: Hit = {}): void => {
    gtagOf()?.('event', action, {
      event_category: CATEGORY,
      event_label: hit.label ?? label,
      value: hit.value ?? Math.round(media.currentTime),
      non_interaction: hit.nonInteraction ?? false,
    });
  };
  const listen = (type: string, listener: () => void): void => media.addEventListener(type, listener, { signal });

  // The shell sent `playerload` before this chunk loaded; v4 sent the page as the label
  if (first) track('Player Load', { label: location.href, nonInteraction: true });
  on('videoload', () => track('Video Load', { nonInteraction: true }));
  on('start', () => track('Start'));
  on('play', () => track('Play'));
  on('pausenoseek', () => track('Pause'));
  // Once per source (v4: once per player)
  let ended = false;
  on('ended', () => {
    if (!ended) track('Ended', { nonInteraction: true });
    ended = true;
  });
  on('error', () => track('Error', { nonInteraction: true }));
  listen('volumechange', () => track('Volume Change', { value: media.muted ? 0 : media.volume }));
  // The size of the player (v4 sent its `width` and `height` options: `0x0` when fluid)
  listen('resize', () => track(`Resize - ${root.clientWidth}x${root.clientHeight}`));
  on('fullscreenchange', () => track(player.store.isFullscreen ? 'Enter Fullscreen' : 'Exit Fullscreen'));
  on('percentsplayed', ({ percent }) => track(`${percent} Percents Played`, { nonInteraction: true }));
  on('seek', ({ seekStart, seekEnd }) => {
    track('Seek Start', { value: seekStart });
    track('Seek End', { value: seekEnd });
  });
}
