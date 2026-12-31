// Google Analytics (T110, v4 `analytics`): the hits for the player events, "Player Load" once per player, nothing
// without `gtag`, and the real layer with a chunk that loads after the media started.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { setup } from '../../../src/features/analytics-ga/index.ts';
import type { FeatureContext, FeatureModule } from '../../../src/player/context.ts';
import { featureEvents } from '../../../src/player/feature-events.ts';
import { FEATURES, type FeatureLoader } from '../../../src/player/features.ts';
import type { Emit } from '../../../src/shell/types.ts';
import { DEMO, LIVE, LIVE_TEST, mountLayer, unmountLayers } from '../helpers/layer.ts';

const features = FEATURES as Record<string, FeatureLoader>;
const loadAnalytics = features.analytics as FeatureLoader;

interface Hit {
  readonly action: string;
  readonly event_category: string;
  readonly event_label: string;
  readonly value: number;
  readonly non_interaction: boolean;
}

type Gtag = (command: string, action: string, params: object) => void;
const page = window as Window & { gtag?: Gtag };

let hits: Hit[];
const actions = (): string[] => hits.map(({ action }) => action);
const disposers: Array<() => void> = [];

beforeEach(() => {
  hits = [];
  page.gtag = (command, action, params) => {
    if (command === 'event') hits.push({ action, ...params } as Hit);
  };
});
afterEach(() => {
  delete page.gtag;
  for (const dispose of disposers.splice(0)) dispose();
  features.analytics = loadAnalytics;
  unmountLayers();
  vi.restoreAllMocks();
});

/** The layer around `setup`: a 320 × 180 player on a detached `<video>`, and its public events. */
function fakeLayer() {
  const media = document.createElement('video');
  const root = Object.assign(document.createElement('div'), { style: 'width: 320px; height: 180px' });
  document.body.append(root);
  const store = { isFullscreen: false };
  const player = Object.assign(document.createElement('div'), { store });
  const events = featureEvents((() => {}) as Emit);
  let source = new AbortController();
  disposers.push(() => {
    source.abort();
    root.remove();
  });
  /** The context of the next source: the listeners of the last one go. */
  const next = (): FeatureContext => {
    source.abort();
    source = new AbortController();
    events.reset();
    const { signal } = source;
    return { media, root, player, source: { publicId: 'dog' }, signal, on: events.listen(signal) } as unknown as FeatureContext;
  };
  return { media, store, emit: events.emit, next };
}

describe('Google Analytics', () => {
  it('sends the v4 hits for the player events', () => {
    const { media, store, emit, next } = fakeLayer();
    // The value of a hit without its own (rounded); with no media, the start position
    media.currentTime = 7.4;
    setup(next());
    emit('videoload');
    emit('start');
    emit('play');
    emit('pausenoseek');
    emit('ended');
    emit('ended');
    emit('error', { code: 4, message: 'The media did not load' });
    // A property, not the setter: the setter queues a real event later
    Object.defineProperty(media, 'muted', { value: true });
    media.dispatchEvent(new Event('volumechange'));
    media.dispatchEvent(new Event('resize'));
    store.isFullscreen = true;
    emit('fullscreenchange');
    emit('percentsplayed', { percent: 25 });
    emit('seek', { seekStart: 0, seekEnd: 10.5 });

    expect(hits.map(({ action, event_label, value, non_interaction }) => [action, event_label, value, non_interaction])).toEqual([
      ['Player Load', location.href, 7, true],
      ['Video Load', 'dog', 7, true],
      ['Start', 'dog', 7, false],
      ['Play', 'dog', 7, false],
      ['Pause', 'dog', 7, false],
      ['Ended', 'dog', 7, true],
      ['Error', 'dog', 7, true],
      // Muted: 0, not the current second (v4 sent it in place of a 0)
      ['Volume Change', 'dog', 0, false],
      ['Resize - 320x180', 'dog', 7, false],
      ['Enter Fullscreen', 'dog', 7, false],
      ['25 Percents Played', 'dog', 7, true],
      ['Seek Start', 'dog', 0, false],
      ['Seek End', 'dog', 10.5, false],
    ]);
    expect(new Set(hits.map(({ event_category }) => event_category))).toEqual(new Set(['Video']));
  });

  it('sends `videoload` and `start` that came before it set up, and "Player Load" once; a new source doubles nothing', () => {
    const { emit, next } = fakeLayer();
    const first = next();
    emit('videoload');
    emit('start');
    emit('pausenoseek');
    setup(first);
    expect(actions()).toEqual(['Player Load', 'Video Load', 'Start']);
    setup(next());
    emit('play');
    emit('pausenoseek');
    expect(actions()).toEqual(['Player Load', 'Video Load', 'Start', 'Play', 'Pause']);
  });

  it('[qa:VIDEO-21579/ga-ended-per-source risk:low] sends "Ended" once per source, again for the next source (v4: once per player)', () => {
    const { emit, next } = fakeLayer();
    setup(next());
    emit('ended');
    emit('ended');
    setup(next());
    emit('ended');
    expect(actions().filter((action) => action === 'Ended')).toHaveLength(2);
  });

  it('takes the public events: the raw play and end under an ad send nothing', () => {
    const { media, next } = fakeLayer();
    setup(next());
    media.dispatchEvent(new Event('play'));
    media.dispatchEvent(new Event('ended'));
    expect(actions()).toEqual(['Player Load']);
  });

  it('without `gtag`: one message per player, and no listeners', () => {
    delete page.gtag;
    const warned = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const { emit, next } = fakeLayer();
    setup(next());
    setup(next());
    expect(warned.mock.calls).toEqual([['[cloudinary-video-player] Google Analytics script (gtag) is missing.']]);
    page.gtag = (_command, action) => hits.push({ action } as Hit);
    emit('start');
    emit('play');
    expect(hits).toEqual([]);
  });

  it('sends the hits of the real layer, also when its chunk loads after the media started', LIVE_TEST, async () => {
    let release = (): void => {};
    features.analytics = (options, source) => {
      const module = loadAnalytics(options, source);
      return module && new Promise<FeatureModule>((resolve) => (release = () => resolve(module)));
    };
    const mounted = mountLayer({ analytics: true });
    mounted.layer.source(DEMO.dog, { sourceTypes: ['mp4'] });
    await mounted.media.play();
    await expect.poll(() => mounted.count('start'), LIVE).toBe(1);
    release();
    await expect.poll(() => actions().slice(0, 3), LIVE).toEqual(['Player Load', 'Video Load', 'Start']);
    expect(hits[1]).toMatchObject({ event_category: 'Video', event_label: DEMO.dog, non_interaction: true });

    // The next source (the chunk at once): its own "Video Load" only, and the listeners of the last source go
    features.analytics = loadAnalytics;
    mounted.layer.source(DEMO.seaTurtle, { sourceTypes: ['mp4'] });
    mounted.layer.play();
    await expect.poll(() => mounted.count('start'), LIVE).toBe(2);
    mounted.media.pause();
    await expect.poll(() => actions().filter((action) => action === 'Pause'), LIVE).toEqual(['Pause']);
    expect(hits.filter(({ action }) => action === 'Video Load').map(({ event_label }) => event_label)).toEqual([DEMO.dog, DEMO.seaTurtle]);
  });
});
