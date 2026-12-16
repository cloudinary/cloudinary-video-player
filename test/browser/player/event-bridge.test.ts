// The event bridge (contracts/events.md, research.md R-03): media events and player state → public events.
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { PlayerEventName } from '../../../src/core/events.ts';
import { normalizeOptions } from '../../../src/core/options/normalize.ts';
import type { VideojsPlayer } from '../../../src/player/element.ts';
import { bridgeEvents } from '../../../src/player/event-bridge.ts';
import type { Emit } from '../../../src/shell/types.ts';
import { DEMO, LIVE, LIVE_TEST, mountLayer, unmountLayers } from '../helpers/layer.ts';

// contracts/events.md, "Media events": public as they are, with no eventData. `error` is not here:
// the layer reports it after the fallback, with eventData (engines.test.ts).
const MEDIA_EVENTS = [
  'loadstart', 'suspend', 'abort', 'emptied', 'stalled', 'loadedmetadata', 'loadeddata', 'canplay',
  'canplaythrough', 'playing', 'waiting', 'seeking', 'seeked', 'ended', 'durationchange', 'timeupdate',
  'progress', 'play', 'pause', 'ratechange', 'volumechange',
] as const;

/** A Video.js player element stand-in: only the store parts the bridge reads. */
function fakePlayer() {
  const listeners = new Set<() => void>();
  const store = {
    isFullscreen: false,
    subscribe: (listener: () => void) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    requestFullscreen: () => Promise.resolve(),
    exitFullscreen: () => Promise.resolve(),
  };
  const player = Object.assign(document.createElement('div'), { store }) as unknown as VideojsPlayer;
  const setFullscreen = (value: boolean): void => {
    store.isFullscreen = value;
    for (const listener of listeners) listener();
  };
  return { player, listeners, setFullscreen };
}

function bridge() {
  const media = document.createElement('video');
  const fake = fakePlayer();
  const emit = vi.fn();
  const bridged = bridgeEvents(media, fake.player, normalizeOptions([{}]), emit as unknown as Emit);
  const fire = (type: string): boolean => media.dispatchEvent(new Event(type));
  const count = (type: PlayerEventName): number => emit.mock.calls.filter(([name]) => name === type).length;
  return { media, emit, fire, count, ...bridged, ...fake };
}

afterEach(unmountLayers);

describe('media events', () => {
  it.each(MEDIA_EVENTS)('forwards %s once, with no eventData', (type) => {
    const { emit, fire } = bridge();
    fire(type);

    expect(emit.mock.calls.filter(([name]) => name === type)).toEqual([[type]]);
  });

  it('does not forward a media error as it is', () => {
    const { fire, count } = bridge();
    fire('error');

    expect(count('error')).toBe(0);
  });
});

describe('fullscreenchange', () => {
  it('fires when the player store enters or leaves fullscreen, not on other store changes', () => {
    const { setFullscreen, count } = bridge();
    setFullscreen(false);
    setFullscreen(true);
    setFullscreen(true);
    setFullscreen(false);

    expect(count('fullscreenchange')).toBe(2);
  });
});

describe('extended events', () => {
  it('fire once per source, and again after reset()', () => {
    const { fire, count, reset } = bridge();
    for (const type of ['loadedmetadata', 'playing', 'loadedmetadata', 'playing']) fire(type);

    expect([count('videoload'), count('start')]).toEqual([1, 1]);
    reset();
    fire('loadedmetadata');
    fire('playing');
    expect([count('videoload'), count('start')]).toEqual([2, 2]);
  });
});

describe('dispose', () => {
  it('stops forwarding and leaves the store', () => {
    const { fire, count, setFullscreen, listeners, dispose } = bridge();
    dispose();
    fire('play');
    setFullscreen(true);

    expect([count('play'), count('fullscreenchange'), listeners.size]).toEqual([0, 0, 0]);
  });
});

describe('in the layer', () => {
  it('resets the extended events on every source change (US9-1)', () => {
    // preload="none" keeps the browser from loading: the media events below are the only ones
    const { layer, media, count } = mountLayer({ preload: 'none', sourceTypes: ['mp4'] });
    const play = (): void => {
      media.dispatchEvent(new Event('loadedmetadata'));
      media.dispatchEvent(new Event('playing'));
    };
    layer.source(DEMO.seaTurtle);
    play();
    play();
    layer.source(DEMO.dog);
    play();

    expect([count('videoload'), count('start')]).toEqual([2, 2]);
  });

  it('emits posterchange and sourcechanged { source, sourceOptions } for each source', () => {
    const { layer, dataOf, count } = mountLayer({ preload: 'none' });
    layer.source(DEMO.dog, { sourceTypes: ['mp4'] });

    expect(count('posterchange')).toBe(1);
    expect(dataOf('sourcechanged')).toEqual([
      { source: expect.objectContaining({ publicId: DEMO.dog, kind: 'video' }), sourceOptions: { sourceTypes: ['mp4'] } },
    ]);
  });

  it('forwards the events of real playback from the <video> inside <hlsjs-video>', async () => {
    const { layer, emitted, count, engine } = mountLayer();
    layer.source(DEMO.seaTurtle, { sourceTypes: ['hls'] });
    layer.play();
    await expect.poll(() => count('timeupdate'), LIVE).toBeGreaterThan(1);
    layer.pause();
    await expect.poll(() => count('pausenoseek'), LIVE).toBe(1);

    expect(engine()).toBe('hlsjs-video');
    const first = (type: PlayerEventName): number => emitted.findIndex((event) => event.type === type);
    for (const type of ['loadstart', 'loadedmetadata', 'canplay', 'play', 'playing', 'timeupdate', 'pause'] as const) expect(first(type)).toBeGreaterThanOrEqual(0);
    // Each extended event follows the media event it comes from
    expect(first('videoload')).toBeGreaterThan(first('loadedmetadata'));
    expect(first('start')).toBeGreaterThan(first('playing'));
    expect(first('pausenoseek')).toBeGreaterThan(first('pause'));
    expect(count('error')).toBe(0);
  }, LIVE_TEST.timeout);
});
