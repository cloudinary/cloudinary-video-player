import { type HlsJsConfig, MIN_AUTO_RESOLUTION } from '../core/adaptive.js';
import type { Engine, Rendition } from '../core/source/types.js';

const ENGINE_TAGS: Readonly<Record<Exclude<Engine, 'native'>, string>> = { hls: 'hlsjs-video', dash: 'dash-video' };

// The engines are the biggest chunks: each loads with the first source that needs it.
const loadEngine = (engine: Exclude<Engine, 'native'>): Promise<unknown> =>
  engine === 'hls' ? import('@videojs/html/media/hlsjs-video') : import('@videojs/html/media/dash-video');

// One task: an engine element that leaves the page detaches from the <video> first (S-7).
const settle = (): Promise<void> => new Promise((resolve) => setTimeout(resolve));

const isEngine = (element: Element | null): element is HTMLElement & { src: string; preload: string } =>
  Object.values(ENGINE_TAGS).includes(element?.localName ?? '');

/**
 * The URL that plays: an engine's manifest, not the `blob:` URL that hls.js and dash.js put on the `<video>`; `''` until
 * the first source is on the media.
 */
export const currentUrl = (media: HTMLVideoElement): string => {
  const parent = media.parentElement;
  return isEngine(parent) ? parent.src : media.currentSrc;
};

type HlsJsElement = HTMLElement & { source: { src: string; engine: { hlsJs: HlsJsConfig }; minAutoResolution: typeof MIN_AUTO_RESOLUTION } };

type DashSettings = { streaming: { capabilities: { useMediaCapabilitiesApi: boolean } } };
type DashSourceElement = HTMLElement & { source: { src: string; engine: { dashJs: DashSettings } } };
// The Cloudinary MPD gives codecs="vp9"; the Media Capabilities API rejects that short string, and dash.js
// then drops the stream. The MSE check (v4, VHS) accepts it.
const DASH_SETTINGS: DashSettings = { streaming: { capabilities: { useMediaCapabilitiesApi: false } } };
type DashElement = HTMLElement & { engine: { on(type: 'error', listener: (event: { error?: { message?: string } }) => void): void } };

// <dash-video> 10.7.0 does not report dash.js errors (<hlsjs-video> does): forward them the same way,
// so a failed DASH rendition falls back like the others. `engine` is the documented escape hatch.
const forwardDashErrors = (wrapper: DashElement): void =>
  wrapper.engine.on('error', ({ error }) => wrapper.dispatchEvent(new ErrorEvent('error', { message: error?.message })));

/**
 * Plays `rendition` on the integrator's `<video>` and returns the element that reports its errors, or `null` once `signal` aborts.
 * A native rendition goes on the `<video>`; hls.js and dash.js wrap it in their element as its
 * `slot="media"` (S-7), so the `<video>` keeps its identity through engine switches. `hlsJs`: the
 * hls.js settings of the ABR strategy.
 */
export async function attachRendition(media: HTMLVideoElement, rendition: Rendition, withCredentials: boolean, signal: AbortSignal, hlsJs?: HlsJsConfig): Promise<HTMLElement | null> {
  const { engine, url } = rendition;
  const crossOrigin = withCredentials ? 'use-credentials' : null;
  const current = media.parentElement;
  const tag = engine === 'native' ? undefined : ENGINE_TAGS[engine];
  if (isEngine(current) && current.localName !== tag) {
    current.replaceWith(media);
    media.removeAttribute('slot');
    await settle();
    // A newer source took over while this one waited
    if (signal.aborted) return null;
  }
  if (engine === 'native') {
    // TODO: v4 dropped `crossorigin` on native media (2ae0259f): an MP4 fails on hosts that answer
    // `Access-Control-Allow-Origin: *` with credentials. Captions no longer need it (they load as Blob URLs).
    if (crossOrigin) media.crossOrigin = crossOrigin;
    media.src = url;
    return media;
  }
  await loadEngine(engine);
  if (signal.aborted) return null;
  const parent = media.parentElement;
  const wrapper = isEngine(parent) ? parent : (document.createElement(ENGINE_TAGS[engine]) as HTMLElement & { src: string; preload: string });
  if (wrapper !== parent) {
    // The hls.js element keeps its own `preload` (default `metadata`) and writes it to the <video>: it gets the player's
    wrapper.preload = media.preload;
    media.replaceWith(wrapper);
    media.slot = 'media';
    wrapper.append(media);
    if (engine === 'dash') forwardDashErrors(wrapper as unknown as DashElement);
    // The engine finds its slotted <video> on slotchange
    await settle();
    if (signal.aborted) return null;
  }
  // hls.js and dash.js send cookies with `crossorigin="use-credentials"` (FR-015)
  if (crossOrigin) wrapper.setAttribute('crossorigin', crossOrigin);
  // hls.js reads its settings when it is built: they come with the src, so it is built once, with them
  if (engine === 'hls' && hlsJs) (wrapper as unknown as HlsJsElement).source = { src: url, engine: { hlsJs }, minAutoResolution: MIN_AUTO_RESOLUTION };
  else if (engine === 'dash') (wrapper as unknown as DashSourceElement).source = { src: url, engine: { dashJs: DASH_SETTINGS } };
  else wrapper.src = url;
  return wrapper;
}
