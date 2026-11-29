import { ERROR_CODE } from '../core/errors.js';
import { MUTED_VOLUME } from '../core/options/defaults.js';
import type { SourceOptions } from '../core/options/types.js';
import { buildSource, type Display } from '../core/source/build-source.js';
import type { Source } from '../core/source/types.js';
import type { Layer, LayerInit } from '../shell/types.js';
import { skinTemplate } from '../skins/v4/template.js';
import { PLAYER_TAG, type VideojsPlayer } from './element.js';
import { bridgeEvents } from './event-bridge.js';
import { attachRendition } from './media.js';

let players = 0;

const ignore = (): void => {};

// Settles when the media loads its metadata (true) or fails (false). Never settles if `signal` aborts first.
const loaded = (media: HTMLVideoElement, target: HTMLElement, signal: AbortSignal): Promise<boolean> =>
  new Promise((resolve) => {
    const options = { once: true, signal };
    media.addEventListener('loadedmetadata', () => resolve(true), options);
    for (const element of new Set([media, target])) element.addEventListener('error', () => resolve(false), options);
  });

/**
 * The player layer: the Video.js 10 player with the v4 skin around the integrator's `<video>`,
 * Cloudinary sources and the public events. The shell calls it once the layer module loads.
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
  let publicId = '';
  let source: Source | undefined;
  let loading = new AbortController();
  // Settles once the current rendition is on the media: play() and pause() wait for it, in call order.
  let attached: Promise<unknown> = Promise.resolve();

  const display = (): Display => ({
    width: root.clientWidth || undefined,
    dpr: devicePixelRatio,
    hdr: matchMedia('(dynamic-range: high)').matches,
  });

  // Renditions in order; the next one plays when one fails (FR-013).
  const play = async (next: Source, signal: AbortSignal): Promise<void> => {
    for (const rendition of next.renditions) {
      const attaching = attachRendition(media, rendition, next.withCredentials);
      attached = attaching.catch(ignore);
      const target = await attaching;
      if (signal.aborted || (await loaded(media, target, signal))) return;
    }
    if (signal.aborted) return;
    const error = media.error;
    emit('error', { code: error?.code ?? ERROR_CODE.NO_SUPPORTED_MEDIA, message: error?.message || 'No supported media found' });
  };

  const load = (id: string, own: SourceOptions = {}): void => {
    loading.abort();
    loading = new AbortController();
    publicId = id;
    source = buildSource({ ...own, publicId: id }, options, display());
    bridge.reset();
    player.poster = source.poster?.url ?? '';
    emit('posterchange');
    void play(source, loading.signal);
    emit('sourcechanged', { source, sourceOptions: own });
  };

  if (options.publicId) load(options.publicId);

  return {
    source: load,
    play: () => void attached.then(() => media.play()).catch(ignore),
    pause: () => void attached.then(() => media.pause()),
    stop: () => {
      media.pause();
      media.currentTime = 0;
    },
    setMuted: (muted) => {
      media.muted = muted;
    },
    setVolume: (volume) => {
      media.volume = Math.min(Math.max(volume, 0), 1);
    },
    seek: (time) => {
      media.currentTime = time;
    },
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
      bridge.dispose();
      player.remove();
    },
  };
}
