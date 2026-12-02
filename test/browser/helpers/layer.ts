// Layer test helpers: the real Video.js 10 layer on an integrator's `<video>`, with a recording `emit`.
// The index registers the player element before the skin's elements (S-3), so import it, not create.ts.
import '../../../src/shell/shell.css';
import type { PlayerEventName } from '../../../src/core/events.ts';
import { normalizeOptions } from '../../../src/core/options/normalize.ts';
import type { PlayerOptions } from '../../../src/core/options/types.ts';
import { createLayer } from '../../../src/player/index.ts';
import { setSkin } from '../../../src/shell/layout.ts';
import type { Emit, Layer } from '../../../src/shell/types.ts';

/**
 * Live `demo` cloud assets (test/e2e/assets.ts lists the end-to-end ones): H.264 HLS and DASH with
 * `sp_auto`, and an ID that does not exist.
 */
export const DEMO = { cloudName: 'demo', seaTurtle: 'sea_turtle', dog: 'dog', missing: 'cld-vp-test-no-such-asset' } as const;

/** Waits for live media: about 30 s per test, 20 s per condition. */
export const LIVE_TEST = { timeout: 30_000 } as const;
export const LIVE = { timeout: 20_000, interval: 100 } as const;

export const ENGINE_TAGS = ['hlsjs-video', 'dash-video'] as const;

/**
 * The accessible name of a player control, as the player gives it: `aria-label`, else the text of its
 * `aria-labelledby` element, else its own text (a hidden label).
 */
export function nameOf(element: Element | null | undefined): string {
  const labelledBy = element?.getAttribute('aria-labelledby');
  const text = labelledBy ? document.getElementById(labelledBy)?.textContent : element?.textContent;
  return element?.getAttribute('aria-label') ?? text?.trim().replace(/\s+/g, ' ') ?? '';
}

export interface MountedLayer {
  readonly layer: Layer;
  readonly root: HTMLElement;
  /** The integrator's `<video>`. */
  readonly media: HTMLVideoElement;
  /** Every public event the layer emitted, in order. */
  readonly emitted: Array<{ readonly type: PlayerEventName; readonly eventData: unknown }>;
  /** How many `type` events the layer emitted. */
  count(type: PlayerEventName): number;
  /** The `eventData` of each `type` event. */
  dataOf(type: PlayerEventName): unknown[];
  /** The engine element around the `<video>` (`hlsjs-video`, `dash-video`), or `native`. */
  engine(): string;
  /** The engine elements that wrapped the `<video>`, in order. */
  readonly engines: string[];
}

const mounted: Array<{ layer: Layer; root: HTMLElement; observer: MutationObserver }> = [];
let ids = 0;

/** The real layer in a 640 px wide root, as the shell creates it (the `<video>` inside the root). */
export function mountLayer(options: PlayerOptions = {}): MountedLayer {
  const root = document.createElement('div');
  root.className = 'cld-video-player';
  root.style.width = '640px';
  const media = document.createElement('video');
  media.id = `integrator-video-${++ids}`;
  media.dataset.owner = 'integrator';
  root.append(media);
  document.body.append(root);

  const emitted: MountedLayer['emitted'] = [];
  const emit = ((type: PlayerEventName, eventData?: unknown) => emitted.push({ type, eventData })) as Emit;
  // Cloudinary analytics off unless a test asks for it: its library (1.8.2) throws from a timer when a view stops in
  // the task it started, which these tests do often (a real page rarely does)
  const normalized = normalizeOptions([{ cloudName: DEMO.cloudName, muted: true, cloudinaryAnalytics: false, ...options }]);
  // As the shell does before it loads the layer
  setSkin(root, normalized.skin, normalized.colors);
  root.classList.toggle('cld-fluid', normalized.fluid);
  const layer = createLayer({ root, media, options: normalized, emit });

  const engines: string[] = [];
  const observer = new MutationObserver((records) => {
    for (const record of records) {
      for (const node of record.addedNodes) {
        if (node instanceof Element && (ENGINE_TAGS as readonly string[]).includes(node.localName)) engines.push(node.localName);
      }
    }
  });
  observer.observe(root, { childList: true, subtree: true });
  mounted.push({ layer, root, observer });

  return {
    layer,
    root,
    media,
    emitted,
    count: (type) => emitted.filter((event) => event.type === type).length,
    dataOf: (type) => emitted.filter((event) => event.type === type).map((event) => event.eventData),
    engine: () => {
      const parent = media.parentElement?.localName ?? '';
      return (ENGINE_TAGS as readonly string[]).includes(parent) ? parent : 'native';
    },
    engines,
  };
}

/** Disposes every mounted layer and removes its root. */
export function unmountLayers(): void {
  for (const { layer, root, observer } of mounted.splice(0)) {
    observer.disconnect();
    layer.dispose();
    root.remove();
  }
}

/**
 * Scrolls the player into or out of view (on a page taller than the viewport, with the player under the top), and
 * settles once the browser saw it there and the next frame and the tasks after it ran: the observers of the features
 * reported by then (an order between observers is not given).
 */
export async function scroll({ root }: MountedLayer, into: boolean): Promise<void> {
  if (into) root.scrollIntoView({ block: 'center' });
  else window.scrollTo(0, 0);
  await new Promise<void>((resolve) => {
    const observer = new IntersectionObserver(([entry]) => {
      if ((entry?.intersectionRatio ?? 0) >= 0.5 !== into) return;
      observer.disconnect();
      resolve();
    }, { threshold: 0.5 });
    observer.observe(root);
  });
  await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(resolve))));
}
