// VideoPlayer before and after ready (contracts/public-api.md §2, FR-003, US1-4), with a fake layer.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { buildSource } from '../../../src/core/source/build-source.ts';
import { startPlayer, videoPlayer } from '../../../src/shell/factories.ts';
import type { PlayerEvent, VideoPlayer } from '../../../src/shell/video-player.ts';
import {
  LIVE_STATE,
  addVideo,
  cleanPage,
  fakeLayerModule,
  journal,
  layers,
  nextEvent,
  optionsOf,
  posterUrl,
  resetFakeModules,
  stubVideoService,
  useFakeModules,
} from '../helpers/shell.ts';

useFakeModules();

beforeEach(resetFakeModules);
afterEach(() => {
  vi.restoreAllMocks();
  cleanPage();
});

describe('the v4 data-cld-source attribute', () => {
  it('[qa:VIDEO-21423/docs-colors risk:high] data-cld-source publicId is the source when no publicId option is set', async () => {
    const player = videoPlayer(addVideo({ 'data-cld-source': '{"publicId":"sea_turtle"}' }), { cloudName: 'demo' });
    await nextEvent(player, 'ready');
    expect(layers[0]?.init.options.publicId).toBe('sea_turtle');
  });

  it('[qa:VIDEO-21423/docs-transformations risk:high] data-cld-source with a transformation sets the source and its URL', async () => {
    const source = JSON.stringify({ publicId: 'sea_turtle', transformation: { effect: 'sepia' } });
    const player = videoPlayer(addVideo({ 'data-cld-source': source }), { cloudName: 'demo', allowUsageReport: false });
    await nextEvent(player, 'ready');
    const { options } = layers[0]!.init;
    expect(buildSource({}, options).renditions[0]?.url).toMatch(/^https:\/\/res\.cloudinary\.com\/demo\/video\/upload\/e_sepia\/.*sea_turtle/);
  });
});

describe('before ready: the call queue (US1-4)', () => {
  it('returns the player from every action and setter, and applies them at ready in call order', async () => {
    const player = videoPlayer(addVideo(), { cloudName: 'demo' });
    player.on('playerload', () => journal.push(['playerload'])).on('ready', () => journal.push(['ready']));

    const returned = [
      player.source('sea_turtle'),
      player.play(),
      player.seek(3),
      player.pause(),
      player.mute(),
      player.unmute(),
      player.setVolume(0.3),
      player.setLoop(true),
      player.setControls(true),
      player.setFluid(true),
      player.maximize(),
      player.exitMaximize(),
      player.stop(),
    ];

    expect(returned.every((value) => value === player)).toBe(true);
    expect(layers).toHaveLength(0);
    await nextEvent(player, 'ready');
    // `playerload` before the replay, `ready` after it (FR-027)
    expect(journal).toEqual([
      ['playerload'],
      ['source', 'sea_turtle', undefined],
      ['play'],
      ['seek', 3],
      ['pause'],
      ['setMuted', true],
      ['setMuted', false],
      ['setVolume', 0.3],
      ['setLoop', true],
      ['setControls', true],
      ['setFluid', true],
      ['maximize'],
      ['exitMaximize'],
      ['stop'],
      ['ready'],
    ]);
  });

  it('keeps the source options of an object source', async () => {
    const player = videoPlayer(addVideo(), { cloudName: 'demo' });
    player.source({ publicId: 'sea_turtle', sourceTypes: ['hls'] }, { poster: 'https://example.test/p.jpg' });
    await nextEvent(player, 'ready');

    expect(layers[0]?.calls).toEqual([
      ['source', 'sea_turtle', { publicId: 'sea_turtle', sourceTypes: ['hls'], poster: 'https://example.test/p.jpg' }],
    ]);
  });

  it('returns an overlay handle before ready; the overlay is added in call order and its calls wait (FR-039)', async () => {
    const player = videoPlayer(addVideo(), { cloudName: 'demo' });
    const spec = { content: { title: 'Hi' } };
    player.source('sea_turtle');
    const overlay = player.addOverlay(spec);
    overlay.show();
    expect(overlay.visible).toBe(false);
    await nextEvent(player, 'ready');

    await vi.waitFor(() => expect(layers[0]?.calls).toEqual([['source', 'sea_turtle', undefined], ['addOverlay', spec], ['overlay.show']]));
  });

  it('runs calls at once after ready', async () => {
    const player = videoPlayer(addVideo(), { cloudName: 'demo' });
    await nextEvent(player, 'ready');

    expect(player.play()).toBe(player);
    expect(layers[0]?.calls).toEqual([['play']]);
  });
});

describe('a start that goes wrong (review of the v5 pull request)', () => {
  it('runs the other queued calls and emits `ready` when one queued call throws', async () => {
    const reported = vi.spyOn(globalThis, 'reportError').mockImplementation(() => {});
    const player = videoPlayer(addVideo(), { cloudName: 'demo' });
    const failed = vi.fn();
    player.on('error', failed).on('playerload', () => {
      layers[0]!.setVolume = () => {
        throw new TypeError('not a volume');
      };
    });
    player.setVolume(0.5).source('sea_turtle').play();
    await nextEvent(player, 'ready');
    expect(layers[0]?.calls).toEqual([['source', 'sea_turtle', undefined], ['play']]);
    expect(reported).toHaveBeenCalledExactlyOnceWith(new TypeError('not a volume'));
    expect(failed).not.toHaveBeenCalled();
  });

  it('rejects the Promises that wait for the player on dispose, and on calls after it', async () => {
    const player = videoPlayer(addVideo(), { cloudName: 'demo' });
    const waiting = [player.loadPlayer(), player.sourcesByTag('turtles'), player.playlistByTag('turtles')];
    player.dispose();
    for (const promise of waiting) await expect(promise).rejects.toMatchObject({ name: 'AbortError' });
    await expect(player.loadPlayer()).rejects.toMatchObject({ name: 'AbortError' });
  });

  it.each(['a failed start', 'dispose'])('gives no unhandled rejection when the caller ignores the Promises: %s', async (end) => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const unhandled = vi.fn((event: PromiseRejectionEvent) => event.preventDefault());
    window.addEventListener('unhandledrejection', unhandled);
    vi.spyOn(fakeLayerModule, 'createLayer').mockImplementation(() => {
      throw new Error('no layer');
    });
    const player = videoPlayer(addVideo(), { cloudName: 'demo', lazy: true });
    const ignoreAll = (): void => void [player.loadPlayer(), player.sourcesByTag('turtles'), player.playlistByTag('turtles')];
    ignoreAll();
    if (end === 'dispose') player.dispose();
    else await nextEvent(player, 'error');
    ignoreAll();
    // The browser reports a rejection in a task of its own
    await new Promise((resolve) => setTimeout(resolve, 50));
    window.removeEventListener('unhandledrejection', unhandled);
    expect(unhandled).not.toHaveBeenCalled();
  });

  it('tells the layer that a queued source() replaces the source of the options', async () => {
    const replaced = videoPlayer(addVideo({ 'data-cld-public-id': 'a' }), { cloudName: 'demo' }).source('b');
    await nextEvent(replaced, 'ready');
    const kept = videoPlayer(addVideo({ 'data-cld-public-id': 'a' }), { cloudName: 'demo' }).play();
    await nextEvent(kept, 'ready');
    expect(layers.map(({ init }) => init.replaced)).toEqual([true, false]);
  });
});

describe('before ready: getters (public-api.md §2 table)', () => {
  it('answer the defaults, and no options, until the options code loads', () => {
    const player = videoPlayer(addVideo(), { cloudName: 'demo', publicId: 'sea_turtle', muted: true, loop: true, skin: 'light' });

    expect(player.options).toBeUndefined();
    expect([player.currentPublicId(), player.getVolume(), player.isMuted(), player.isLooping(), player.getSkin()]).toEqual(['', 1, false, false, 'dark']);
  });

  // [qa:options-on-demand/options-apply-by-ready risk:high]
  it('answer from the options once they load, never with the player object', async () => {
    stubVideoService(); // holds the saved configuration, so the player stays before ready
    const video = addVideo({ 'data-cld-public-id': 'sea_turtle' });
    const { player } = startPlayer(video, { cloudName: 'demo', muted: true, loop: true }, true);
    await optionsOf(player);

    const answers = {
      currentPublicId: player.currentPublicId(),
      currentSourceUrl: player.currentSourceUrl(),
      duration: player.duration(),
      getCurrentTime: player.getCurrentTime(),
      getVolume: player.getVolume(),
      isMuted: player.isMuted(),
      isMaximized: player.isMaximized(),
      isLooping: player.isLooping(),
      hasControls: player.hasControls(),
      isFluid: player.isFluid(),
      videojs: player.videojs,
    };

    expect(layers).toHaveLength(0);
    expect(answers).toEqual({
      currentPublicId: 'sea_turtle',
      currentSourceUrl: '',
      duration: Number.NaN,
      getCurrentTime: 0,
      getVolume: 0.4,
      isMuted: true,
      isMaximized: false,
      isLooping: true,
      hasControls: false,
      isFluid: false,
      videojs: undefined,
    });
    expect(Object.values(answers)).not.toContain(player);
    player.dispose(); // its saved-configuration request must not reach a later test
  });

  it('give volume 1 and not muted without `muted`', () => {
    const player = videoPlayer(addVideo(), { cloudName: 'demo' });

    expect([player.getVolume(), player.isMuted()]).toEqual([1, false]);
  });

  // [qa:options-on-demand/early-calls-win-over-options risk:high]
  it('give the last requested public ID, also over the options that load later', async () => {
    stubVideoService();
    const { player } = startPlayer(addVideo(), { cloudName: 'demo', publicId: 'sea_turtle' }, true);
    player.source('dog');

    expect(player.currentPublicId()).toBe('dog');
    await optionsOf(player);
    expect(player.currentPublicId()).toBe('dog');
    player.dispose();
  });

  it('give the root from el(): the wrapper around the <video>', () => {
    const video = addVideo();
    const player = videoPlayer(video, { cloudName: 'demo' });

    expect(player.el().classList.contains('cld-video-player')).toBe(true);
    expect(player.el().firstElementChild).toBe(video);
  });

  // Regression: before ready, currentPoster() gives the poster the shell painted on the <video> (FR-038).
  it('give the poster URL from currentPoster() once the poster shows', async () => {
    stubVideoService(); // holds the saved configuration, so the player stays before ready
    const video = addVideo();
    const { player } = startPlayer(video, { cloudName: 'demo', publicId: 'sea_turtle' }, true);
    await expect.poll(() => video.poster).toBe(posterUrl('sea_turtle'));

    expect(layers).toHaveLength(0);
    expect(player.currentPoster()).toBe(posterUrl('sea_turtle'));
    player.dispose(); // its saved-configuration request must not reach a later test
  });

  it('paint the poster of the last source on the <video> before the layer loads (SC-012)', async () => {
    stubVideoService();
    const video = addVideo();
    const { player } = startPlayer(video, { cloudName: 'demo', publicId: 'sea_turtle' }, true);
    player.source('dog');

    await expect.poll(() => video.poster).toBe(posterUrl('dog'));
    expect(layers).toHaveLength(0);
    player.dispose();
  });
});

describe('the skin (public-api.md §3: getSkin, setSkin)', () => {
  const skinClasses = (player: VideoPlayer): string[] => [...player.el().classList].filter((name) => name.startsWith('cld-video-player-skin-'));

  it('gives the skin of the options, dark by default', async () => {
    const [plain, light] = [videoPlayer(addVideo(), { cloudName: 'demo' }), videoPlayer(addVideo(), { cloudName: 'demo', skin: 'light' })];
    await Promise.all([optionsOf(plain), optionsOf(light)]);
    expect([plain.getSkin(), light.getSkin()]).toEqual(['dark', 'light']);
  });

  it('takes the skin from the v4 skin class of the <video>', async () => {
    const player = videoPlayer(addVideo({ class: 'cld-video-player cld-video-player-skin-light' }), { cloudName: 'demo' });
    await nextEvent(player, 'ready');

    expect([player.getSkin(), skinClasses(player)]).toEqual(['light', ['cld-video-player-skin-light']]);
  });

  it('switches the skin class at once, and keeps the given colors', async () => {
    const player = videoPlayer(addVideo(), { cloudName: 'demo', skin: 'light', colors: { accent: '#ff0000' } });
    await nextEvent(player, 'ready');

    expect(player.setSkin('dark')).toBe(player);
    expect([player.getSkin(), skinClasses(player)]).toEqual(['dark', ['cld-video-player-skin-dark']]);
    player.setSkin('light');
    expect([player.getSkin(), skinClasses(player)]).toEqual(['light', ['cld-video-player-skin-light']]);
    expect(player.el().style.getPropertyValue('--color-accent')).toBe('#ff0000');
  });

  it('keeps a switch made before the saved configuration applies', async () => {
    const requests = stubVideoService();
    const { player, applied } = startPlayer(addVideo(), { cloudName: 'demo', publicId: 'sea_turtle' }, true);
    player.setSkin('light');
    expect(skinClasses(player)).toEqual(['cld-video-player-skin-light']);
    await expect.poll(() => requests.length).toBe(1);
    requests[0]?.respond({ playerOptions: { skin: 'dark' } });
    await applied;

    expect([player.getSkin(), skinClasses(player)]).toEqual(['light', ['cld-video-player-skin-light']]);
  });

  it('ignores a name other than dark or light, with a warning', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const player = videoPlayer(addVideo(), { cloudName: 'demo' });
    await nextEvent(player, 'ready');

    expect(player.setSkin('blue' as 'dark')).toBe(player);
    expect([player.getSkin(), skinClasses(player)]).toEqual(['dark', ['cld-video-player-skin-dark']]);
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('Skin "blue" is ignored'));
  });
});

describe('after ready: getters', () => {
  it('answer the live values of the layer', async () => {
    const player = videoPlayer(addVideo(), { cloudName: 'demo' });
    await nextEvent(player, 'ready');

    expect({
      currentPublicId: player.currentPublicId(),
      currentSourceUrl: player.currentSourceUrl(),
      currentPoster: player.currentPoster(),
      duration: player.duration(),
      currentTime: player.getCurrentTime(),
      volume: player.getVolume(),
      muted: player.isMuted(),
      maximized: player.isMaximized(),
      loop: player.isLooping(),
      controls: player.hasControls(),
      fluid: player.isFluid(),
    }).toEqual(LIVE_STATE);
    expect(player.videojs).toBe(layers[0]?.videojs);
  });
});

describe('listeners (contracts/events.md)', () => {
  it('run at once before ready, with the v4 handler shape', () => {
    const player = videoPlayer(addVideo(), { cloudName: 'demo' });
    const handler = vi.fn();

    expect(player.on('seek', handler)).toBe(player);
    expect(player.trigger('seek', { seekStart: 1, seekEnd: 5 })).toBe(player);
    expect(handler).toHaveBeenCalledExactlyOnceWith({ type: 'seek', Player: player, eventData: { seekStart: 1, seekEnd: 5 } }, { seekStart: 1, seekEnd: 5 });
  });

  it('take a list of event names, as v4', () => {
    const player = videoPlayer(addVideo(), { cloudName: 'demo' });
    const handler = vi.fn();
    const once = vi.fn();
    player.on(['play', 'pause'], handler).one(['play', 'pause'], once);
    player.trigger('play').trigger('pause').trigger('play');
    expect([handler.mock.calls.length, once.mock.calls.length]).toEqual([3, 2]);
    player.off(['play', 'pause'], handler).trigger('play').trigger('pause');
    expect(handler).toHaveBeenCalledTimes(3);
  });

  it('keep an on() handler after a one() of the same handler; the same on() twice is one listener', () => {
    const player = videoPlayer(addVideo(), { cloudName: 'demo' });
    const handler = vi.fn();
    player.on('play', handler).on('play', handler).one('play', handler);
    player.trigger('play').trigger('play');
    expect(handler).toHaveBeenCalledTimes(3);
    player.off('play', handler).trigger('play');
    expect(handler).toHaveBeenCalledTimes(3);
  });

  it('one() runs once; off() removes one handler or every handler of the event', () => {
    const player = videoPlayer(addVideo(), { cloudName: 'demo' });
    const once = vi.fn();
    const kept = vi.fn();
    const removed = vi.fn();
    player.one('mute', once).on('mute', kept).on('mute', removed).off('mute', removed);
    player.trigger('mute').trigger('mute');

    expect([once.mock.calls.length, kept.mock.calls.length, removed.mock.calls.length]).toEqual([1, 2, 0]);
    player.off('mute').trigger('mute');
    expect(kept).toHaveBeenCalledTimes(2);
  });

  it('attached right after creation get playerload, ready and the events of the layer (FR-027)', async () => {
    const player = videoPlayer(addVideo(), { cloudName: 'demo' });
    const types: string[] = [];
    const record = (event: PlayerEvent): void => {
      types.push(event.type);
      expect(event.Player).toBe(player);
    };
    player.on('playerload', record).on('ready', record).on('videoload', record);
    await nextEvent(player, 'ready');
    layers[0]?.init.emit('videoload');

    expect(types).toEqual(['playerload', 'ready', 'videoload']);
  });
});

describe('dispose (FR-005)', () => {
  it('drops the queue: queued calls never reach the layer', async () => {
    const player = videoPlayer(addVideo(), { cloudName: 'demo' });
    const ready = vi.fn();
    player.on('ready', ready).play().seek(10);
    player.dispose();
    // A later player goes through the same setup steps: once it is ready, the first one is past them too
    const witness = videoPlayer(addVideo(), { cloudName: 'demo' });
    await nextEvent(witness, 'ready');

    expect(layers.map((layer) => layer.init.root)).toEqual([witness.el()]);
    expect(ready).not.toHaveBeenCalled();
  });

  it('disposes the layer once, emits dispose once, removes the wrapper and the listeners', async () => {
    const video = addVideo();
    const player = videoPlayer(video, { cloudName: 'demo' });
    await nextEvent(player, 'ready');
    const root = player.el();
    const onDispose = vi.fn();
    const onPlay = vi.fn();
    player.on('dispose', onDispose).on('play', onPlay);

    player.dispose();
    player.dispose();

    expect(layers[0]?.calls.filter(([name]) => name === 'dispose')).toHaveLength(1);
    expect(onDispose).toHaveBeenCalledOnce();
    expect(root.isConnected).toBe(false);
    player.trigger('play');
    expect(onPlay).not.toHaveBeenCalled();
  });

  it('ignores calls after dispose and still returns the player', async () => {
    const player = videoPlayer(addVideo(), { cloudName: 'demo' });
    await nextEvent(player, 'ready');
    player.dispose();

    expect(player.play().seek(3)).toBe(player);
    expect(layers[0]?.calls).toEqual([['dispose']]);
  });
});
