// Ads (T103, T104, v4 `ads`, R-04): Google IMA ads, client side, from `adTagUrl` (VAST or VMAP). One ads session per
// player, as v4 (`adsInPlaylist` changes nothing, S-4): the ads go with the first content that plays, and end when the
// source changes after they started. Any failure means no ads: the content plays. The layer's ad gate holds the
// content and the public media events.
import type { AdContext } from '../../player/context.js';
import type { AdErrorEvent, AdsManager, Ima, ImaWindow } from './ima.js';

const SDK_URL = 'https://imasdk.googleapis.com/js/sdkloader/ima3.js';

// The host covers the controls (30) and the overlays (25), below the context menu (40). A shadow root keeps IMA's
// `<video>` elements out of the player's media discovery (S-4).
const STYLE = `:host{position:absolute;inset:0;z-index:35}:host([hidden]){display:none}div{width:100%;height:100%}
span{position:absolute;top:calc(var(--media-spacing)*2);inset-inline-start:calc(var(--media-spacing)*2);
padding:var(--media-spacing) calc(var(--media-spacing)*2);border-radius:var(--media-spacing);
background:var(--media-popover);color:var(--media-popover-foreground);font-size:calc(var(--media-spacing)*2.75);
pointer-events:none}`;

const ignore = (): void => {};

let sdk: Promise<Ima> | undefined;

/** The IMA SDK, once per page. A page that loaded it keeps its own (v4 needed the page to load it). */
function loadSdk(): Promise<Ima> {
  sdk ??= new Promise((resolve, reject) => {
    const loaded = (): Ima | undefined => (window as ImaWindow).google?.ima;
    const ima = loaded();
    if (ima) {
      resolve(ima);
      return;
    }
    const script = Object.assign(document.createElement('script'), { src: SDK_URL, async: true });
    const fail = (): void => reject(new Error(`cloudinary: the IMA SDK did not load: ${SDK_URL}`));
    script.onload = () => {
      const ready = loaded();
      if (ready) resolve(ready);
      else fail();
    };
    // An ad blocker, or no network
    script.onerror = fail;
    document.head.append(script);
  });
  return sdk;
}

/** The ad host: IMA's container and the `adLabel`, shown during an ad break. */
function createHost(label: string): { host: HTMLElement; slot: HTMLElement } {
  const host = document.createElement('div');
  host.className = 'cld-ads';
  host.hidden = true;
  const style = document.createElement('style');
  style.textContent = STYLE;
  const slot = document.createElement('div');
  const shadow = host.attachShadow({ mode: 'open' });
  shadow.append(style, slot);
  if (label) {
    const text = document.createElement('span');
    text.textContent = label;
    shadow.append(text);
  }
  return { host, slot };
}

export function startAds({ media, player, emit, on, options, signal, gate }: AdContext): void {
  const container = player.querySelector('media-container') as HTMLElement;
  const { host, slot } = createHost(options.adLabel);
  container.append(host);
  // The listeners and IMA objects of the session
  const session = new AbortController();
  const cleanups: Array<() => void> = [() => host.remove()];
  let manager: AdsManager | undefined;
  let requested = false;
  let started = false;
  let preroll = false;
  let postroll = false;
  let inBreak = false;
  let contentEnded = false;
  let postrollTimer = 0;
  let finishPostroll = ignore;

  const destroy = (): void => {
    if (session.signal.aborted) return;
    session.abort();
    window.clearTimeout(postrollTimer);
    for (const cleanup of cleanups.splice(0)) cleanup();
  };

  // The content goes on: after a break, a failure, or a pre-roll that did not come (Firefox resumes without a pause)
  const resume = (): void => {
    const wasBreak = inBreak;
    if (inBreak) {
      inBreak = false;
      host.hidden = true;
      gate.setBreak(false);
      emit('adend');
    }
    if (finishPostroll !== ignore) finishPostroll();
    else if (!gate.released) gate.release();
    // A post-roll after `postrollTimeout` leaves the content at its end; a break in a replay plays it on
    else if (wasBreak && !media.ended) void media.play().catch(ignore);
  };

  // No more ads: the content plays as without them
  const end = (): void => {
    if (session.signal.aborted) return;
    resume();
    destroy();
  };

  // A broken handler ends the ads, never the content
  const guard =
    <A extends unknown[]>(handler: (...args: A) => void) =>
    (...args: A): void => {
      try {
        handler(...args);
      } catch (error) {
        reportError(error);
        end();
      }
    };

  const fail = (event: AdErrorEvent): void => {
    const error = event.getError();
    emit('adserror', { code: error.getErrorCode(), message: error.getMessage() });
    end();
  };

  const run = (ima: Ima): void => {
    ima.settings.setLocale(options.locale);
    const display = new ima.AdDisplayContainer(slot, media);
    const loader = new ima.AdsLoader(display);
    cleanups.push(() => {
      manager?.destroy();
      loader.destroy();
      display.destroy();
    });
    let initialized = false;
    // In a user gesture when there is one: phones play the ad with sound only then
    const initialize = (): void => {
      if (initialized) return;
      initialized = true;
      display.initialize();
    };
    for (const type of ['click', 'keydown']) player.addEventListener(type, guard(initialize), { capture: true, signal: session.signal });

    const start = (): void => {
      if (started || !manager) return;
      // v4: ads that load after the pre-roll timeout do not play
      if (preroll && gate.released) {
        end();
        return;
      }
      if (preroll && !requested) return;
      started = true;
      initialize();
      manager.init(container.clientWidth, container.clientHeight, ima.ViewMode.NORMAL);
      manager.setVolume(media.muted ? 0 : media.volume);
      manager.start();
    };

    loader.addEventListener(ima.AdErrorEvent.Type.AD_ERROR, guard(fail));
    loader.addEventListener(
      ima.AdsManagerLoadedEvent.Type.ADS_MANAGER_LOADED,
      guard((event) => {
        const settings = new ima.AdsRenderingSettings();
        // iPhone: the ad plays in the content `<video>`, and IMA puts the content back
        settings.restoreCustomPlaybackStateOnAdBreakComplete = true;
        settings.uiElements = options.showCountdown ? [ima.UiElements.AD_ATTRIBUTION, ima.UiElements.COUNTDOWN] : [];
        const loaded = event.getAdsManager(media, settings);
        manager = loaded;
        loaded.addEventListener(ima.AdErrorEvent.Type.AD_ERROR, guard(fail));
        loaded.addEventListener(
          ima.AdEvent.Type.CONTENT_PAUSE_REQUESTED,
          guard(() => {
            // The post-roll came in time
            window.clearTimeout(postrollTimer);
            inBreak = true;
            gate.setBreak(true, loaded.isCustomPlaybackUsed());
            media.pause();
            host.hidden = false;
            emit('adstart');
          }),
        );
        loaded.addEventListener(ima.AdEvent.Type.CONTENT_RESUME_REQUESTED, guard(resume));
        loaded.addEventListener(ima.AdEvent.Type.ALL_ADS_COMPLETED, guard(resume));
        loaded.addEventListener(ima.AdEvent.Type.STARTED, guard(() => emit('ads-ad-started')));
        // A VAST tag (no ad rules) has no cue points: one pre-roll. In seconds; -1 is a post-roll.
        const cues = loaded.getCuePoints();
        preroll = !cues.length || cues.includes(0);
        postroll = cues.includes(-1);
        if (!preroll) gate.release();
        start();
      }),
    );

    gate.onPlayRequest(
      guard(() => {
        requested = true;
        start();
      }),
    );
    gate.onEnded(() => {
      // Once: a replay that ends gets no post-roll
      if (session.signal.aborted || contentEnded) return undefined;
      contentEnded = true;
      loader.contentComplete();
      if (!postroll || !started) return undefined;
      return new Promise<void>((resolve) => {
        finishPostroll = () => {
          finishPostroll = ignore;
          window.clearTimeout(postrollTimer);
          resolve();
        };
        postrollTimer = window.setTimeout(() => {
          emit('adtimeout');
          finishPostroll();
        }, options.postrollTimeout);
      });
    });

    media.addEventListener('volumechange', () => manager?.setVolume(media.muted ? 0 : media.volume), { signal: session.signal });
    const observer = new ResizeObserver(
      guard(() => {
        if (started) manager?.resize(container.clientWidth, container.clientHeight, ima.ViewMode.NORMAL);
      }),
    );
    observer.observe(container);
    cleanups.push(() => observer.disconnect());

    const request = new ima.AdsRequest();
    request.adTagUrl = options.adTagUrl;
    request.linearAdSlotWidth = container.clientWidth;
    request.linearAdSlotHeight = container.clientHeight;
    request.nonLinearAdSlotWidth = container.clientWidth;
    request.nonLinearAdSlotHeight = container.clientHeight / 3;
    request.setAdWillAutoPlay(media.autoplay);
    request.setAdWillPlayMuted(media.muted);
    loader.requestAds(request);
  };

  // The ads go with the content they started with
  on('sourcechanged', () => {
    if (started) end();
  });
  signal.addEventListener('abort', destroy, { once: true });
  loadSdk().then((ima) => {
    if (!session.signal.aborted) guard(run)(ima);
  }, end);
}
