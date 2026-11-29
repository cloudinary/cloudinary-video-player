import { ERROR_CODE, probeCloudinaryError } from '../core/errors.js';
import type { PlayerErrorData } from '../core/events.js';
import { MUTED_VOLUME } from '../core/options/defaults.js';
import type { SourceOptions } from '../core/options/types.js';
import { buildSource } from '../core/source/build-source.js';
import type { Rendition, Source } from '../core/source/types.js';
import { measureDisplay } from '../shell/poster-url.js';
import type { Layer, LayerInit } from '../shell/types.js';
import { skinTemplate } from '../skins/v4/template.js';
import type { FeatureModule } from './context.js';
import { PLAYER_TAG, type VideojsPlayer } from './element.js';
import { bridgeEvents } from './event-bridge.js';
import { FEATURES } from './features.js';
import { attachRendition } from './media.js';

let players = 0;

const ignore = (): void => {};

/** Settles with `null` when the media loads its metadata, or with the error event. Never settles once `signal` aborts. */
const loaded = (media: HTMLVideoElement, target: HTMLElement, signal: AbortSignal): Promise<Event | null> =>
  new Promise((resolve) => {
    const options = { once: true, signal };
    media.addEventListener('loadedmetadata', () => resolve(null), options);
    for (const element of new Set([media, target])) element.addEventListener('error', resolve, options);
  });

// hls.js and dash.js errors carry a MediaError in the event; a native one is on the media.
const errorData = (event: Event, media: HTMLVideoElement): PlayerErrorData => {
  const error = (event as Partial<ErrorEvent>).error as MediaError | undefined ?? media.error;
  return { code: error?.code ?? ERROR_CODE.NO_SUPPORTED_MEDIA, message: error?.message || 'No supported media found' };
};

/**
 * The player layer: the Video.js 10 player with the v4 skin around the integrator's `<video>`,
 * Cloudinary sources, the optional features and the public events. The shell calls it once the
 * layer module loads.
 */
export function createLayer({ root, media, options, emit }: LayerInit): Layer {
  const player = document.createElement(PLAYER_TAG) as VideojsPlayer;
  const container = document.createRange().createContextualFragment(skinTemplate(`cld-vp-${++players}`));
  const controlsBar = container.querySelector('media-controls') as HTMLElement;
  container.firstElementChild?.prepend(media);
  player.append(container);
  root.append(player);
  root.classList.add(`cld-video-player-skin-${options.skin}`);

  // Controls that v4 showed only on request
  if (!options.showJumpControls) for (const button of player.querySelectorAll('media-seek-button')) button.remove();
  if (!options.pictureInPictureToggle) player.querySelector('media-pip-button')?.remove();

  // The skin draws the controls; the native ones would sit on top
  media.controls = false;
  media.muted = options.muted ?? false;
  if (media.muted) media.volume = MUTED_VOLUME;
  media.loop = options.loop ?? false;
  media.playsInline = options.playsinline ?? false;
  media.preload = options.preload ?? 'metadata';
  media.autoplay = options.autoplayMode === 'always' || (options.autoplay === true && options.autoplayMode !== 'never');

  let controls = false;
  const setControls = (visible: boolean): void => {
    controls = visible;
    controlsBar.style.display = visible ? '' : 'none';
  };
  setControls(options.controls ?? false);
  root.classList.toggle('cld-fluid', options.fluid ?? false);

  const bridge = bridgeEvents(media, player, options, emit);
  // The modules of the features these options turn on: loaded once, set up for each source
  const features = Object.values(FEATURES).flatMap((load) => load(options) ?? []);
  let teardowns: Array<() => void> = [];
  let publicId = '';
  let source: Source | undefined;
  let loading = new AbortController();
  // Settles once the current rendition is on the media: the playback actions wait for it, in call order.
  let attached: Promise<unknown> = Promise.resolve();

  const setUp = async (next: Source, signal: AbortSignal, feature: Promise<FeatureModule>): Promise<void> => {
    try {
      const teardown = await (await feature).setup({ media, root, player, options, source: next, signal, emit });
      if (!teardown) return;
      if (signal.aborted) teardown();
      else teardowns.push(teardown);
    } catch (error) {
      // A broken feature never stops playback
      reportError(error);
    }
  };

  const tearDown = (): void => {
    for (const teardown of teardowns) teardown();
    teardowns = [];
  };

  // After every rendition failed: Cloudinary's error header tells why (missing, private, processing, …).
  const fail = async (next: Source, rendition: Rendition, event: Event, signal: AbortSignal): Promise<void> => {
    const probed = await probeCloudinaryError(rendition.url, {
      fetch,
      signal,
      fetchErrorUsingGet: options.fetchErrorUsingGet,
      withCredentials: next.withCredentials,
      publicId: next.publicId ?? '',
      cloudName: next.cloud.cloudName ?? '',
    });
    if (!signal.aborted) emit('error', probed ?? errorData(event, media));
  };

  // Renditions in order; the next one plays when one fails (FR-013).
  const play = async (next: Source, signal: AbortSignal): Promise<void> => {
    for (const [index, rendition] of next.renditions.entries()) {
      // A new src pauses the media: a fallback resumes what was playing
      const resume = !media.paused;
      const attaching = attachRendition(media, rendition, next.withCredentials);
      attached = attaching.catch(ignore);
      const target = await attaching;
      if (resume && !signal.aborted) void media.play().catch(ignore);
      const failure = await loaded(media, target, signal);
      if (!failure) {
        // Errors after the media loaded are public as they are
        for (const element of new Set([media, target])) element.addEventListener('error', (event) => emit('error', errorData(event, media)), { signal });
        return;
      }
      if (index === next.renditions.length - 1) await fail(next, rendition, failure, signal);
    }
  };

  const load = (id: string, own: SourceOptions = {}): void => {
    loading.abort();
    tearDown();
    loading = new AbortController();
    const { signal } = loading;
    const next = buildSource({ ...own, publicId: id }, options, measureDisplay(root));
    publicId = id;
    source = next;
    bridge.reset();
    player.poster = next.poster?.url ?? '';
    emit('posterchange');
    void play(next, signal);
    for (const feature of features) void setUp(next, signal, feature);
    emit('sourcechanged', { source: next, sourceOptions: own });
  };

  if (options.publicId) load(options.publicId);

  return {
    source: load,
    play: () => void attached.then(() => media.play()).catch(ignore),
    pause: () => void attached.then(() => media.pause()),
    stop: () =>
      void attached.then(() => {
        media.pause();
        media.currentTime = 0;
      }),
    setMuted: (muted) => {
      media.muted = muted;
    },
    setVolume: (volume) => {
      media.volume = Math.min(Math.max(volume, 0), 1);
    },
    seek: (time) =>
      void attached.then(() => {
        media.currentTime = time;
      }),
    setLoop: (loop) => {
      media.loop = loop;
    },
    setControls,
    setFluid: (fluid) => {
      root.classList.toggle('cld-fluid', fluid);
    },
    maximize: () => void player.store.requestFullscreen().catch(ignore),
    exitMaximize: () => void player.store.exitFullscreen().catch(ignore),
    state: {
      get currentPublicId() {
        return publicId;
      },
      get currentSourceUrl() {
        return media.currentSrc;
      },
      get currentPoster() {
        return source?.poster?.url ?? '';
      },
      get duration() {
        return media.duration;
      },
      get currentTime() {
        return media.currentTime;
      },
      get volume() {
        return media.volume;
      },
      get muted() {
        return media.muted;
      },
      get maximized() {
        return player.store.isFullscreen;
      },
      get loop() {
        return media.loop;
      },
      get controls() {
        return controls;
      },
      get fluid() {
        return root.classList.contains('cld-fluid');
      },
    },
    videojs: player,
    dispose: () => {
      loading.abort();
      tearDown();
      bridge.dispose();
      player.remove();
    },
  };
}
