// Cloudinary analytics (T111, v4 `cloudinaryAnalytics`): one view per source, sent when it ends, with the asset, the
// player and the custom data; no view for a source that changed before the chunk set up; a live stream on its own
// endpoint; each view from `videoload`; and the views of the real layer, also for an HLS source change while playing.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { VERSION } from '../../../src/core/version.ts';
import { setup } from '../../../src/features/cloudinary-analytics/index.ts';
import type { NormalizedOptions } from '../../../src/core/options/normalize.ts';
import type { Source } from '../../../src/core/source/types.ts';
import type { FeatureContext } from '../../../src/player/context.ts';
import { FEATURES } from '../../../src/player/features.ts';
import { DEMO, LIVE, LIVE_TEST, mountLayer, unmountLayers } from '../helpers/layer.ts';

interface ViewEvent {
  readonly eventName: string;
  readonly eventDetails: Record<string, unknown>;
}

interface Beacon {
  readonly url: string;
  readonly events: ViewEvent[];
}

const VIEWS = 'https://video-analytics-api.cloudinary.com/v1/video-analytics';
const LIVE_VIEWS = 'https://video-analytics-api.cloudinary.com/v1/live-streams';

let beacons: Beacon[];
const teardowns: Array<() => void> = [];
const names = ({ events }: Beacon): string[] => events.map(({ eventName }) => eventName);

beforeEach(() => {
  beacons = [];
  vi.spyOn(navigator, 'sendBeacon').mockImplementation((url, data) => {
    beacons.push({ url: String(url), events: JSON.parse(String((data as FormData).get('events'))) as ViewEvent[] });
    return true;
  });
});
afterEach(() => {
  for (const teardown of teardowns.splice(0)) teardown();
  unmountLayers();
  vi.restoreAllMocks();
});

/** The context of one source on a detached `<video>`, and its teardown (the next source, or dispose). */
function start(
  media: HTMLVideoElement,
  { publicId = 'dog', type = 'upload', cloudinaryAnalytics = true as unknown, signal = new AbortController().signal, loaded = true } = {},
): () => void {
  // `videoload` of the source came already, or never comes
  const on = (event: string, handler: () => void): void => {
    if (event === 'videoload' && loaded) handler();
  };
  const ctx = { media, options: { cloudinaryAnalytics }, source: { publicId, type, cloud: { cloudName: 'demo' } }, signal, on, currentUrl: () => media.currentSrc };
  const teardown = setup(ctx as unknown as FeatureContext) ?? (() => {});
  teardowns.push(teardown);
  return teardown;
}

describe('Cloudinary analytics', () => {
  it('sends one view per source when it ends: the asset, the player, the custom data and the media events', () => {
    const media = document.createElement('video');
    const customData = { customData1: 'one', customData5: 'five' };
    const end = start(media, { cloudinaryAnalytics: { customData } });
    media.dispatchEvent(new Event('play'));
    media.dispatchEvent(new Event('pause'));
    expect(beacons).toEqual([]);
    end();
    start(media, { publicId: 'sea_turtle', cloudinaryAnalytics: { customData } });
    media.dispatchEvent(new Event('play'));

    expect(beacons.map(({ url }) => url)).toEqual([VIEWS]);
    const [view] = beacons as [Beacon];
    expect(names(view)).toEqual(['viewStart', 'play', 'pause', 'viewEnd']);
    expect(view.events[0]?.eventDetails).toMatchObject({
      trackingType: 'manual',
      videoPlayer: { type: 'cloudinary video player', version: VERSION },
      customerData: { providedData: customData, videoData: { cloudName: 'demo', publicId: 'dog' } },
    });
  });

  it('gives a view that starts while the media plays that play once, also when its event is still on the way', async () => {
    const media = document.createElement('video');
    Object.defineProperty(media, 'paused', { value: false });
    const end = start(media);
    await Promise.resolve();
    media.dispatchEvent(new Event('play'));
    media.dispatchEvent(new Event('pause'));
    media.dispatchEvent(new Event('play'));
    end();
    expect(beacons.map(names)).toEqual([['viewStart', 'play', 'pause', 'play', 'viewEnd']]);
  });

  it('loads only with the option on and a cloud name', () => {
    const load = (cloudinaryAnalytics: unknown, cloudName?: string) =>
      FEATURES.cloudinaryAnalytics?.({ cloudinaryAnalytics } as NormalizedOptions, { cloud: { cloudName } } as Source) !== undefined;
    expect([load(true, 'demo'), load({ customData: {} }, 'demo'), load(false, 'demo'), load(true)]).toEqual([true, true, false, false]);
  });

  it('starts no view for a source that changed before it set up', () => {
    const media = document.createElement('video');
    expect(setup({ media, options: { cloudinaryAnalytics: true }, source: { publicId: 'dog', cloud: { cloudName: 'demo' } }, signal: AbortSignal.abort() } as unknown as FeatureContext)).toBeUndefined();
    const end = start(media);
    end();
    expect(beacons.map(names)).toEqual([['viewStart', 'viewEnd']]);
  });

  it('starts the view at `videoload`: a source that never loads sends nothing', () => {
    const media = document.createElement('video');
    start(media, { loaded: false })();
    expect(beacons).toEqual([]);
  });

  it('starts the view at the page load: a source that changes before then stops nothing and sends nothing', () => {
    const readyState = vi.spyOn(document, 'readyState', 'get').mockReturnValue('loading');
    const media = document.createElement('video');
    // As the layer does: the signal aborts, then the teardown runs
    const changed = new AbortController();
    const end = start(media, { signal: changed.signal });
    changed.abort();
    end();
    const next = start(media, { publicId: 'sea_turtle' });
    readyState.mockReturnValue('complete');
    window.dispatchEvent(new Event('load'));
    next();

    expect(beacons.map(names)).toEqual([['viewStart', 'viewEnd']]);
    expect(beacons[0]?.events[0]?.eventDetails).toMatchObject({ customerData: { videoData: { cloudName: 'demo', publicId: 'sea_turtle' } } });
  });

  it('sends a live stream to its own endpoint when the view starts', () => {
    start(document.createElement('video'), { publicId: 'my-stream', type: 'live' });
    expect(beacons.map(({ url }) => url)).toEqual([LIVE_VIEWS]);
    expect(beacons[0]?.events[0]?.eventDetails).toMatchObject({ liveStreamData: { cloudName: 'demo', publicId: 'my-stream' } });
  });

  it('sends the views of the real layer; after an HLS source change while playing, the view has the next source', LIVE_TEST, async () => {
    const mounted = mountLayer({ cloudinaryAnalytics: true });
    // The library reads the duration at `loadedmetadata`; hls.js can change it later, when the stream ends
    let duration = NaN;
    mounted.media.addEventListener('loadedmetadata', () => (duration = mounted.media.duration));
    mounted.layer.source(DEMO.dog, { sourceTypes: ['hls'] });
    mounted.layer.play();
    await expect.poll(() => mounted.count('start'), LIVE).toBe(1);

    // The engine attaches after the change: the view starts at `videoload`, with the next source's duration
    mounted.layer.source(DEMO.seaTurtle, { sourceTypes: ['hls'] });
    mounted.layer.play();
    await expect.poll(() => beacons.length, LIVE).toBe(1);
    await expect.poll(() => mounted.count('start'), LIVE).toBe(2);
    mounted.media.pause();
    await expect.poll(() => mounted.count('pause'), LIVE).toBe(1);
    unmountLayers();

    const [first = [], second = []] = beacons.map(names);
    // Each view has its play once: it came before the view started, or after
    for (const view of [first, second]) {
      expect([view[0], view.at(-1), view.filter((name) => name === 'play').length]).toEqual(['viewStart', 'viewEnd', 1]);
    }
    expect(second.slice(1, -1).sort()).toEqual(['loadMetadata', 'pause', 'play']);
    const loadMetadata = beacons[1]?.events.find(({ eventName }) => eventName === 'loadMetadata');
    expect(loadMetadata?.eventDetails.videoDuration).toBe(duration);
    // The manifest, not the `blob:` URL that hls.js puts on the `<video>`
    expect(beacons[0]?.events[0]?.eventDetails.videoUrl).toMatch(/^https:.*\/dog\.m3u8\b/);
    expect(beacons[1]?.events[0]?.eventDetails.videoUrl).toMatch(/^https:.*\/sea_turtle\.m3u8\b/);
    expect(beacons.map(({ events: [viewStart] }) => (viewStart?.eventDetails.customerData as { videoData?: unknown } | undefined)?.videoData)).toEqual([
      { cloudName: 'demo', publicId: DEMO.dog },
      { cloudName: 'demo', publicId: DEMO.seaTurtle },
    ]);
  });
});
