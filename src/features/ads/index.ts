// Ads (T103, T104, v4 `ads`, R-04): Google IMA ads, client side, from `adTagUrl` (VAST or VMAP). One ads session per
// player, as v4 (`adsInPlaylist` changes nothing, S-4): the ads go with the first content that plays, and end when the
// source changes after they started. Any failure means no ads: the content plays. The layer's ad gate holds the
// content and the public media events.
import type { AdContext } from '../../player/context.js';
import { HIDDEN_LABEL, playerText } from '../shared/text.js';
import type { Ad, AdErrorEvent, AdsManager, Ima, ImaWindow } from './ima.js';

const SDK_URL = 'https://imasdk.googleapis.com/js/sdkloader/ima3.js';

// The host covers the controls (30) and the overlays (25), below the context menu (40). A shadow root keeps IMA's
// `<video>` elements out of the player's media discovery (S-4). Its `<slot>` shows the ad bar, which stays in the
// player's tree for the skin CSS and the player locale. For a non-linear ad, the host is the request's non-linear slot:
// a band of a third of the player at the bottom, under the controls and moving up with them as the captions do, with
// no label and no bar.
const STYLE = `:host{position:absolute;inset:0;z-index:35}:host([hidden]){display:none}div{width:100%;height:100%}
:host([data-overlay]){top:auto;height:calc(100%/3);z-index:25;transform:translateY(var(--media-caption-track-y,0px));
transition:transform var(--media-caption-track-duration,0s) ease-out var(--media-caption-track-delay,0s)}
:host([data-overlay]) :is(span,slot){display:none}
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

// The ad bar (developer, 2026-12-01): pause and mute, as the control bar is under the ad
const BAR = `
<div class="cld-ads-bar">
<button type="button" class="media-button cld-ads-pause"><media-icon family="compat" class="media-button-icon"></media-icon></button>
<button type="button" class="media-button cld-ads-mute"><media-icon family="compat" class="media-button-icon"></media-icon></button>
</div>`;

/** A button state: its skin icon and its Video.js text (the play button's and the mute button's). */
type Face = readonly [icon: string, token: string, english: string];
const PAUSE: Face = ['pause', 'buttons.pause', 'Pause'];
const PLAY: Face = ['play', 'buttons.play', 'Play'];
const MUTE: Face = ['volume-high', 'buttons.mute', 'Mute'];
const UNMUTE: Face = ['volume-off', 'buttons.unmute', 'Unmute'];

/** Shows `face` on `button`. A new text for a new state only: a screen reader reads a new name again. */
function setFace(button: HTMLButtonElement, [icon, token, english]: Face): void {
  const glyph = button.firstElementChild as Element;
  if (glyph.getAttribute('name') === icon) return;
  glyph.setAttribute('name', icon);
  button.replaceChildren(glyph, playerText(token, english, HIDDEN_LABEL));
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
  shadow.append(document.createElement('slot'));
  return { host, slot };
}

export function startAds({ media, player, emit, on, options, signal, gate }: AdContext): void {
  const container = player.querySelector('media-container') as HTMLElement;
  const { host, slot } = createHost(options.adLabel);
  const bar = document.createRange().createContextualFragment(BAR).firstElementChild as HTMLElement;
  const [pauseButton, muteButton] = bar.children as unknown as [HTMLButtonElement, HTMLButtonElement];
  host.append(bar);
  container.append(host);
  // The listeners and IMA objects of the session
  const session = new AbortController();
  // A dispose during a break gives the integrator's `<video>` back as it was
  const cleanups: Array<() => void> = [() => inBreak && holdFocus(false), () => host.remove()];
  let manager: AdsManager | undefined;
  let requested = false;
  let started = false;
  let preroll = false;
  let postroll = false;
  let inBreak = false;
  let contentEnded = false;
  let postrollTimer = 0;
  let finishPostroll = ignore;
  let adPaused = false;
  let returnFocus: HTMLElement | null = null;

  const showMuted = (): void => setFace(muteButton, media.muted ? UNMUTE : MUTE);
  const showPaused = (paused: boolean): void => {
    adPaused = paused;
    setFace(pauseButton, paused ? PLAY : PAUSE);
  };
  showPaused(false);
  showMuted();
  media.addEventListener('volumechange', showMuted, { signal });
  muteButton.addEventListener('click', () => (media.muted = !media.muted));
  // Keys and pointer presses in the bar stay in it: the player's hotkeys and tap-to-play never act on the content
  bar.addEventListener('keydown', (event) => event.stopPropagation());
  for (const type of ['pointerdown', 'pointerup']) bar.addEventListener(type, (event) => event.stopPropagation());

  // During a break, the keyboard reaches only the ad bar in the player; the focus can still leave the player. The
  // container leaves the tab order too: its keys act on the content. The focus moves only when it was in the player.
  // After the break the container gets its tab order back (none without controls: create.ts).
  let tabIndex = container.tabIndex;
  const holdFocus = (on: boolean): void => {
    for (const element of container.children) if (element !== host) (element as HTMLElement).inert = on;
    if (on) tabIndex = container.tabIndex;
    container.tabIndex = on ? -1 : tabIndex;
    if (on) {
      const active = document.activeElement as HTMLElement | null;
      returnFocus = active && player.contains(active) ? active : null;
      if (returnFocus) pauseButton.focus();
    } else if (bar.contains(document.activeElement)) {
      (returnFocus?.isConnected ? returnFocus : container).focus();
    }
    if (!on) returnFocus = null;
  };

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
      holdFocus(false);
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

    // IMA's area: the host when it shows, else the player
    const resize = (): void => {
      const box = host.hidden ? container : host;
      if (started) manager?.resize(box.clientWidth, box.clientHeight, ima.ViewMode.NORMAL);
    };

    // A non-linear ad, over the playing content (v4 `videojs-ima`): IMA's frame takes the host's band, so the rest of
    // the player stays the player's. IMA refuses an area smaller than the slot it chose the ad for (error 501), and
    // takes the ad away after its minimum suggested duration with no event: the band goes then too.
    let overlayTimer = 0;
    cleanups.push(() => window.clearTimeout(overlayTimer));
    const showOverlay = (ad: Ad | null): void => {
      window.clearTimeout(overlayTimer);
      host.toggleAttribute('data-overlay', ad !== null);
      if (!inBreak) host.hidden = !ad;
      resize();
      const seconds = ad?.getMinSuggestedDuration() ?? 0;
      if (seconds > 0) overlayTimer = window.setTimeout(guard(() => showOverlay(null)), seconds * 1000);
    };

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
            showOverlay(null);
            holdFocus(true);
            emit('adstart');
          }),
        );
        loaded.addEventListener(ima.AdEvent.Type.CONTENT_RESUME_REQUESTED, guard(resume));
        loaded.addEventListener(
          ima.AdEvent.Type.ALL_ADS_COMPLETED,
          guard(() => {
            showOverlay(null);
            resume();
          }),
        );
        loaded.addEventListener(
          ima.AdEvent.Type.LOADED,
          guard((event) => {
            const ad = event.getAd();
            if (!ad || ad.isLinear()) return;
            showOverlay(ad);
            // The content plays under it: no pre-roll timeout
            gate.release();
          }),
        );
        loaded.addEventListener(ima.AdEvent.Type.STARTED, guard(() => {
          showPaused(false);
          emit('ads-ad-started');
        }));
        // IMA also pauses the ad by itself (a click on the ad)
        loaded.addEventListener(ima.AdEvent.Type.PAUSED, guard(() => showPaused(true)));
        loaded.addEventListener(ima.AdEvent.Type.RESUMED, guard(() => showPaused(false)));
        pauseButton.addEventListener('click', guard(() => (adPaused ? loaded.resume() : loaded.pause())), { signal: session.signal });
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
    const observer = new ResizeObserver(guard(resize));
    observer.observe(container);
    cleanups.push(() => observer.disconnect());

    const request = new ima.AdsRequest();
    request.adTagUrl = options.adTagUrl;
    request.linearAdSlotWidth = container.clientWidth;
    request.linearAdSlotHeight = container.clientHeight;
    request.nonLinearAdSlotWidth = container.clientWidth;
    // The host's band for a non-linear ad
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
