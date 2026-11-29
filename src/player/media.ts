import type { Engine, Rendition } from '../core/source/types.js';

const ENGINE_TAGS: Readonly<Record<Exclude<Engine, 'native'>, string>> = { hls: 'hlsjs-video', dash: 'dash-video' };

// The engines are the biggest chunks: each loads with the first source that needs it.
const loadEngine = (engine: Exclude<Engine, 'native'>): Promise<unknown> =>
  engine === 'hls' ? import('@videojs/html/media/hlsjs-video') : import('@videojs/html/media/dash-video');

// One task: an engine element that leaves the page detaches from the <video> first (S-7).
const settle = (): Promise<void> => new Promise((resolve) => setTimeout(resolve));

const isEngine = (element: Element | null): element is HTMLElement & { src: string } =>
  Object.values(ENGINE_TAGS).includes(element?.localName ?? '');

/**
 * Plays `rendition` on the integrator's `<video>` and returns the element that reports its errors.
 * A native rendition goes on the `<video>`; hls.js and dash.js wrap it in their element as its
 * `slot="media"` (S-7), so the `<video>` keeps its identity through engine switches.
 */
export async function attachRendition(media: HTMLVideoElement, rendition: Rendition, withCredentials: boolean): Promise<HTMLElement> {
  const { engine, url } = rendition;
  const crossOrigin = withCredentials ? 'use-credentials' : null;
  const current = media.parentElement;
  const tag = engine === 'native' ? undefined : ENGINE_TAGS[engine];
  if (isEngine(current) && current.localName !== tag) {
    current.replaceWith(media);
    media.removeAttribute('slot');
    await settle();
  }
  if (engine === 'native') {
    if (crossOrigin) media.crossOrigin = crossOrigin;
    media.src = url;
    return media;
  }
  await loadEngine(engine);
  const parent = media.parentElement;
  const wrapper = isEngine(parent) ? parent : (document.createElement(ENGINE_TAGS[engine]) as HTMLElement & { src: string });
  if (wrapper !== parent) {
    media.replaceWith(wrapper);
    media.slot = 'media';
    wrapper.append(media);
    // The engine finds its slotted <video> on slotchange
    await settle();
  }
  // hls.js and dash.js send cookies with `crossorigin="use-credentials"` (FR-015)
  if (crossOrigin) wrapper.setAttribute('crossorigin', crossOrigin);
  wrapper.src = url;
  return wrapper;
}
