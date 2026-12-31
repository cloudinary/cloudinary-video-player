import { hlsJsConfig, type HlsJsConfig } from '../core/adaptive.js';
import { ERROR_CODE, LIVE_NOT_STARTED_ERROR, probeCloudinaryError, probeRequest, startLiveRetry, startNotReadyWatchdog } from '../core/errors.js';
import type { PlayerErrorData } from '../core/events.js';
import { AD_DEFAULTS } from '../core/options/defaults.js';
import { cleanOptions, normalizeOptions, type RawOptions } from '../core/options/normalize.js';
import type { AdOptions, SourceOptions } from '../core/options/types.js';
import { buildSource, mergeOptions } from '../core/source/build-source.js';
import type { Overlay, OwnOverlaySpec } from '../core/overlay.js';
import type { PlaylistItem } from '../core/playlist/types.js';
import type { Rendition, Source } from '../core/source/types.js';
import { itemSource, videoSourceItems } from '../core/source/video-sources.js';
import { uniqueId } from '../core/unique-id.js';
import { MUTED_VOLUME } from '../core/volume.js';
import { environment } from '../shell/environment.js';
import { boxRatio, setAspectRatio } from '../shell/layout.js';
import { measureDisplay } from '../shell/poster-url.js';
import type { Layer, LayerInit } from '../shell/types.js';
import { skinTemplate } from '../skins/v4/template.js';
import { createAdGate } from './ad-gate.js';
import type { FeatureModule } from './context.js';
import { PLAYER_TAG, type VideojsPlayer } from './element.js';
import { createErrorDisplay } from './error-display.js';
import { bridgeEvents } from './event-bridge.js';
import { featureEvents } from './feature-events.js';
import { FEATURES } from './features.js';
import { loadFont, setFont } from './font.js';
import { attachRendition, currentUrl } from './media.js';
import { sendUsageReport } from './usage-report.js';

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
export function createLayer({ root, media, options, emit: send, replaced = false }: LayerInit): Layer {
  const player = document.createElement(PLAYER_TAG) as VideojsPlayer;
  const container = document.createRange().createContextualFragment(skinTemplate(uniqueId('player')));
  const controlsBar = container.querySelector('media-controls') as HTMLElement;
  container.firstElementChild?.prepend(media);
  // The Video.js translation provider: the labels follow the nearest `lang` (usually the page's), and the locale pack
  // of a language other than English loads on demand
  const i18n = document.createElement('media-i18n');
  i18n.append(container);
  player.append(i18n);
  root.append(player);
  // A direct child of <media-container>: its CSS hides the controls while it shows
  const errorDisplay = createErrorDisplay(player.querySelector('media-container') as HTMLElement);

  // Controls that v4 showed only on request, and the big play button that v4 could turn off
  if (!options.showJumpControls) for (const button of player.querySelectorAll('media-seek-button')) button.remove();
  if (!options.pictureInPictureToggle) player.querySelector('media-pip-button')?.remove();
  if ((options.controlBar as { fullscreenToggle?: boolean } | undefined)?.fullscreenToggle === false) player.querySelector('media-fullscreen-button')?.remove();
  if (!options.bigPlayButton) player.querySelector('.video-controls-center-play')?.remove();
  // The side double taps seek; without them, a double tap anywhere goes fullscreen (Video.js: the `center` region then
  // covers the whole video). `touch`, also for a value that is not valid, keeps the v4 mouse double click.
  for (const gesture of player.querySelectorAll('media-gesture[type="doubletap"][action="seekStep"]')) {
    if (options.seekOnDoubleTap === false) gesture.remove();
    else if (options.seekOnDoubleTap !== 'all') gesture.setAttribute('pointer', 'touch');
  }
  // `init` (v4): the big play button shows until each source starts (skin.css)
  root.classList.toggle('cld-big-play-init', options.bigPlayButton === 'init');
  // Hidden, not removed: the features still find the bar (skin.css)
  root.classList.toggle('cld-no-control-bar', options.controlBar === false);
  setFont(root, options.fontFace);

  // The skin draws the controls; the native ones would sit on top
  media.controls = false;
  // The container is the Tab stop; Firefox would give the <video> one more (v4 did the same)
  media.tabIndex = -1;
  media.muted = options.muted ?? false;
  if (media.muted) media.volume = MUTED_VOLUME;
  media.loop = options.loop ?? false;
  media.playsInline = options.playsinline ?? false;
  media.preload = options.preload ?? 'metadata';
  // v4: a mode wins over `autoplay` (`on-scroll` plays when the player is visible)
  media.autoplay = options.autoplayMode === undefined ? options.autoplay === true : options.autoplayMode === 'always';

  let controls = false;
  let fluid = options.fluid ?? false;
  // Without controls the player is a playing box, as v4: no taps, double taps or keys act on it, and it is no Tab stop
  // (Video.js gives the container `tabindex="0"` only when it has none)
  const inputs = [...player.querySelectorAll<HTMLElement & { disabled: boolean }>('media-gesture, media-hotkey')];
  const mediaContainer = player.querySelector('media-container') as HTMLElement;
  const setControls = (visible: boolean): void => {
    controls = visible;
    controlsBar.style.display = visible ? '' : 'none';
    for (const input of inputs) input.disabled = !visible;
    mediaContainer.tabIndex = visible ? 0 : -1;
  };
  setControls(options.controls ?? false);

  // The public events, also to the features that listen to them
  const events = featureEvents(send);
  const { emit } = events;
  // Aborts on dispose
  const life = new AbortController();
  // WCAG 2.2.1: the controls stay up while the keyboard focus is in them (Video.js 10 only restarts its 2-second idle
  // timer on focus). A mouse click focuses a button too, but must not keep the controls up, and it hands the controls
  // back to the idle timer when the keyboard focus is already in them.
  let unlockControls: (() => void) | undefined;
  const unlock = (): void => {
    unlockControls?.();
    unlockControls = undefined;
  };
  controlsBar.addEventListener('focusin', (event) => {
    if (!unlockControls && (event.target as Element).matches(':focus-visible')) unlockControls = player.store.requestControlsLock();
  }, { signal: life.signal });
  controlsBar.addEventListener('focusout', (event) => {
    if (!controlsBar.contains(event.relatedTarget as Node | null)) unlock();
  }, { signal: life.signal });
  // Capture: the sliders stop the pointerdown
  controlsBar.addEventListener('pointerdown', unlock, { capture: true, signal: life.signal });
  // The seek preview shows the pointer time, which a Tab focus does not move (0:00 until then): from the first key
  // that seeks, it shows the new time (skin.css)
  const timeSlider = player.querySelector('.media-time-slider') as HTMLElement;
  timeSlider.addEventListener('keydown', (event) => {
    if (/^(Arrow|Page|Home$|End$)/.test(event.key)) timeSlider.dataset.cldKeyed = '';
  }, { signal: life.signal });
  timeSlider.addEventListener('focusout', () => delete timeSlider.dataset.cldKeyed, { signal: life.signal });
  // Ads (R-04): the gate holds the content from the first play request, also while the ads chunk loads
  const ads = options.ads?.adTagUrl ? ({ ...AD_DEFAULTS, ...options.ads } as Required<AdOptions>) : undefined;
  const gate = ads && createAdGate(media, ads.prerollTimeout, emit, life.signal);
  const bridge = bridgeEvents(media, player, options, emit, gate);
  const report = (error: PlayerErrorData): void => {
    errorDisplay.show(error);
    emit('error', error);
  };
  let teardowns: Array<() => void> = [];
  let publicId = '';
  let sourceOptions: SourceOptions = {};
  let source: Source | undefined;
  // Aborts when the attached playlist ends
  let playlist: AbortSignal | undefined;
  // The usage report leaves out the options at these values
  const defaults = normalizeOptions([], environment());
  let stopWatchdog = ignore;
  // v4: iOS never buffers ahead before play, so metadata counts as ready there
  const readyState = environment().ios ? HTMLMediaElement.HAVE_METADATA : HTMLMediaElement.HAVE_ENOUGH_DATA;
  let loading = new AbortController();
  // Settles once the current rendition is on the media: the playback actions wait for it, in call order.
  let attached: Promise<unknown> = Promise.resolve();

  // The mute button is the volume pop-up's trigger, and Video.js closes a pop-up on a click on its trigger: while the
  // pop-up is open, a click only mutes, as the button does (the `toggleMuted` action), and the pop-up stays
  for (const mute of player.querySelectorAll('media-mute-button[commandfor]')) {
    const popup = player.querySelector(`#${mute.getAttribute('commandfor')}`) as HTMLElement & { open: boolean };
    mute.addEventListener('click', (event) => {
      if (!popup.open) return;
      event.stopImmediatePropagation();
      player.store.setMuted(!(player.store.muted || player.store.volume === 0));
    }, { capture: true, signal: life.signal });
  }

  // The big play button stays clear of the control bar, also when the bar wraps on a small player: the skin keeps it
  // above the bar's height (skin.css)
  const bottomBar = player.querySelector('.video-controls-video-bottom') as HTMLElement;
  const barSize = new ResizeObserver(() => mediaContainer.style.setProperty('--cld-bar-height', `${bottomBar.offsetHeight}px`));
  barSize.observe(bottomBar);
  life.signal.addEventListener('abort', () => barSize.disconnect());

  const setUp = async (next: Source, signal: AbortSignal, feature: Promise<FeatureModule>): Promise<void> => {
    try {
      const module = await feature;
      // A newer source took over while the module loaded
      if (signal.aborted) return;
      const teardown = await module.setup({
        media, root, player, options, source: next, signal, emit, on: events.listen(signal), loadSource: load, play: requestPlay,
        addOverlay: (spec) => addOverlay(spec, signal), sourceOf, loadFont, currentUrl: () => currentUrl(media),
      });
      if (!teardown) return;
      if (signal.aborted) teardown();
      else teardowns.push(teardown);
    } catch (error) {
      // A broken feature never stops playback
      reportError(error);
    }
  };

  const tearDown = (): void => {
    for (const teardown of teardowns) {
      try {
        teardown();
      } catch (error) {
        // A broken feature never stops the next source or dispose
        reportError(error);
      }
    }
    teardowns = [];
  };

  // "Video is not ready" after `maxTries` checks, unless the media plays or buffers enough first (v4).
  const watch = (signal: AbortSignal): void => {
    const stop = startNotReadyWatchdog({
      // Set by DEFAULTS; the type keeps every option optional
      maxTries: options.maxTries as number,
      videoTimeout: options.videoTimeout as number,
      isReady: () => media.readyState >= readyState,
      onNotReady: report,
      timers: window,
    });
    for (const type of ['play', 'canplaythrough']) media.addEventListener(type, stop, { once: true, signal });
    signal.addEventListener('abort', stop, { once: true });
    stopWatchdog = stop;
  };

  // A live stream that has not started: check it until it answers, then load it again (v4).
  const retryLive = (next: Source, rendition: Rendition, signal: AbortSignal): void => {
    report(LIVE_NOT_STARTED_ERROR);
    const stop = startLiveRetry({
      isAvailable: async (check) =>
        (await fetch(rendition.url, probeRequest({ signal: check, fetchErrorUsingGet: options.fetchErrorUsingGet, withCredentials: next.withCredentials }))).ok,
      onAvailable: () => load(publicId, sourceOptions),
      timers: window,
    });
    signal.addEventListener('abort', stop, { once: true });
  };

  // After every rendition failed: Cloudinary's error header tells why (missing, private, processing, …).
  const fail = async (next: Source, rendition: Rendition, event: Event, signal: AbortSignal): Promise<void> => {
    stopWatchdog();
    if (next.type === 'live') {
      retryLive(next, rendition, signal);
      return;
    }
    const probed = await probeCloudinaryError(rendition.url, {
      fetch,
      signal,
      fetchErrorUsingGet: options.fetchErrorUsingGet,
      withCredentials: next.withCredentials,
      publicId: next.publicId ?? '',
      cloudName: next.cloud.cloudName ?? '',
    });
    if (!signal.aborted) report(probed ?? errorData(event, media));
  };

  // Renditions in order; the next one plays when one fails (FR-013).
  const play = async (next: Source, hlsJs: HlsJsConfig | undefined, signal: AbortSignal): Promise<void> => {
    for (const [index, rendition] of next.renditions.entries()) {
      // A new src pauses the media, as in Video.js: only a fallback rendition resumes what was playing
      const resume = index > 0 && !media.paused;
      const attaching = attachRendition(media, rendition, next.withCredentials, signal, hlsJs);
      attached = attaching.catch(ignore);
      let target: HTMLElement | null | undefined;
      try {
        target = await attaching;
      } catch (error) {
        // The engine files did not load: the next rendition plays, as after a media error
        reportError(error);
      }
      if (signal.aborted || target === null) return;
      // Video.js reads the mute state of an hls.js or dash.js element before the element has its <video> (false), and
      // no `volumechange` follows: the mute button would show the sound on
      if (target && target !== media) player.store.setMuted(media.muted);
      if (resume) void media.play().catch(ignore);
      const failure = target ? await loaded(media, target, signal) : new Event('error');
      if (target && !failure) {
        // Errors after the media loaded are public as they are
        const onError = (event: Event): void => {
          // iPhone: an ad plays in the content `<video>`, and IMA reports its errors
          if (gate?.hides('error')) return;
          stopWatchdog();
          report(errorData(event, media));
        };
        for (const element of new Set([media, target])) element.addEventListener('error', onError, { signal });
        return;
      }
      if (failure && index === next.renditions.length - 1) await fail(next, rendition, failure, signal);
    }
  };

  const load = (id: string, own: SourceOptions = {}): void => {
    loading.abort();
    tearDown();
    loading = new AbortController();
    const { signal } = loading;
    // Cleaned once: a secret in the source options warns once
    const clean = cleanOptions(own as RawOptions) as SourceOptions;
    const display = measureDisplay(root);
    const next = buildSource({ ...clean, publicId: id }, options, display);
    // hls.js only: the ABR strategy of the source, else of the player
    const strategy = clean.adaptiveStreaming?.strategy ?? options.adaptiveStreaming?.strategy;
    const hlsJs = strategy && hlsJsConfig(strategy, { hdr: display.hdr, ios: environment().ios });
    sendUsageReport({ options: mergeOptions(clean, options), defaults, cloudName: next.cloud.cloudName, playlist: playlist?.aborted === false });
    publicId = id;
    sourceOptions = own;
    source = next;
    // Audio only (v4): the waveform poster stays and the controls never hide
    root.classList.toggle('cld-audio', next.kind === 'audio');
    errorDisplay.hide();
    media.addEventListener('playing', () => errorDisplay.hide(), { signal });
    // The height: `aspectRatio` or `width`:`height`, else 16:9 until the delivered video tells its own ratio (Video.js 8)
    const aspectRatio = clean.aspectRatio ?? boxRatio(options);
    setAspectRatio(root, aspectRatio);
    if (!aspectRatio) {
      media.addEventListener('loadedmetadata', () => {
        if (media.videoWidth && !gate?.hides('loadedmetadata')) setAspectRatio(root, `${media.videoWidth}:${media.videoHeight}`);
      }, { signal });
    }
    bridge.reset();
    events.reset();
    player.poster = next.poster?.url ?? '';
    emit('posterchange');
    watch(signal);
    void play(next, hlsJs, signal);
    // A feature module loads with the first source that needs it (`import()` loads it once), and sets up per source
    for (const loadFeature of Object.values(FEATURES)) {
      const feature = loadFeature(options, next);
      if (feature) void setUp(next, signal, feature);
    }
    emit('sourcechanged', { source: next, sourceOptions: own });
  };

  // v4: without a public ID, the first item of the source switcher loads
  const items = videoSourceItems(options.videoSources);
  // `replaced`: the call in the queue loads its source
  if (!replaced) {
    if (options.publicId) load(options.publicId);
    else if (items[0]) load(...itemSource(items[0], items));
  }
  if (ads && gate) {
    import('../features/ads/index.js')
      .then(({ startAds }) => startAds({ media, player, emit, on: events.listen(life.signal), options: ads, signal: life.signal, gate: gate.hooks }))
      .catch((error: unknown) => {
        // No ads: the content plays
        reportError(error);
        gate.hooks.setBreak(false);
        gate.hooks.release();
      });
  }

  // The source at the call by default: its overlays go with it
  const addOverlay = (spec: OwnOverlaySpec, signal = loading.signal): Promise<Overlay> => {
    const created = import('../features/overlay/index.js').then(({ createOverlay }) => createOverlay({ media, player, signal }, spec));
    created.catch(reportError);
    return created;
  };
  // The source an item loads as: the upcoming card shows its poster (the same URL, so loaded once) and title. The
  // playlist widget asks for a poster `width` wide.
  const sourceOf = (item: PlaylistItem, width?: number): Source => {
    const display = measureDisplay(root);
    return buildSource(item, options, width === undefined ? display : { ...display, width });
  };
  const requestPlay = (): void => {
    gate?.requestPlay();
    void attached.then(() => media.play()).catch(ignore);
  };

  return {
    source: load,
    play: requestPlay,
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
    // Every player has the fluid layout (Video.js 10); the value is kept for isFluid() only
    setFluid: (value) => {
      fluid = value;
    },
    maximize: () => void player.store.requestFullscreen().catch(ignore),
    exitMaximize: () => void player.store.exitFullscreen().catch(ignore),
    addOverlay,
    attachPlaylist: (link) => {
      playlist = link.signal;
      import('../features/playlist/index.js')
        .then(({ addControls }) => addControls({ media, player, emit, on: events.listen(link.signal), addOverlay, sourceOf }, link))
        .catch(reportError);
      // v4: the widget shows when `playlistWidget` is given, unless `show` is false
      const widget = options.playlistWidget;
      if (widget && widget.show !== false) {
        import('../features/playlist/widget.js').then(({ addWidget }) => addWidget({ root, sourceOf }, link, widget)).catch(reportError);
      }
    },
    sourcesByTag: (tag, byTag) => import('../features/playlist/index.js').then(({ sourcesByTag }) => sourcesByTag(tag, options.cloud, byTag)),
    state: {
      get currentPublicId() {
        return publicId;
      },
      get currentSourceUrl() {
        return currentUrl(media);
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
        return fluid;
      },
    },
    videojs: player,
    dispose: () => {
      life.abort();
      loading.abort();
      tearDown();
      bridge.dispose();
      errorDisplay.dispose();
      // Before the removal: Chrome gives an <img> whose `src` changes after it left the page (Video.js clears the
      // poster's) a document listener that keeps the whole player alive
      for (const image of player.querySelectorAll('img')) image.removeAttribute('src');
      player.remove();
    },
  };
}
