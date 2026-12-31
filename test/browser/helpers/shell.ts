// Shell test helpers: a fake layer module (no Video.js, no network), a fake video service and page clean-up.
import { vi } from 'vitest';
import type { PlayerEventName } from '../../../src/core/events.ts';
import type { NormalizedOptions } from '../../../src/core/options/normalize.ts';
import type { PlaylistItem } from '../../../src/core/playlist/types.ts';
import { setLoaders } from '../../../src/shell/load-player.ts';
import type { Layer, LayerInit, LayerModule, LayerState, PosterModule } from '../../../src/shell/types.ts';
import type { PlayerEvent, VideoPlayer } from '../../../src/shell/video-player.ts';

/** What a fake layer reports once ready: every value differs from the before-ready answers. */
export const LIVE_STATE: LayerState = {
  currentPublicId: 'live-id',
  currentSourceUrl: 'blob:live',
  currentPoster: 'https://example.test/live.jpg',
  duration: 42,
  currentTime: 7,
  volume: 0.25,
  muted: true,
  maximized: true,
  loop: true,
  controls: true,
  fluid: true,
};

export interface FakeLayer extends Layer {
  /** What the shell gave this layer. */
  readonly init: LayerInit;
  /** Method calls in order, as `[name, ...args]`. */
  readonly calls: unknown[][];
}

/** Every fake layer call of the page, in order; a test may push event names into it too. */
export const journal: unknown[][] = [];

/** One `sourcesByTag()` call of a fake layer, held until the test answers it. */
export interface TagRequest {
  readonly tag: string;
  resolve(items: PlaylistItem[]): void;
  reject(error: Error): void;
}

export const tagRequests: TagRequest[] = [];

/** A layer that records its calls. */
export function createFakeLayer(init: LayerInit): FakeLayer {
  const calls: unknown[][] = [];
  const record =
    (name: string) =>
    (...args: unknown[]): void => {
      calls.push([name, ...args]);
      journal.push([name, ...args]);
    };
  return {
    init,
    calls,
    source: record('source'),
    play: record('play'),
    pause: record('pause'),
    stop: record('stop'),
    setMuted: record('setMuted'),
    setVolume: record('setVolume'),
    seek: record('seek'),
    setLoop: record('setLoop'),
    setControls: record('setControls'),
    setFluid: record('setFluid'),
    maximize: record('maximize'),
    exitMaximize: record('exitMaximize'),
    addOverlay: (spec) => {
      record('addOverlay')(spec);
      const overlay = { visible: false, show: record('overlay.show'), hide: record('overlay.hide'), remove: record('overlay.remove') };
      return Promise.resolve(overlay);
    },
    attachPlaylist: record('attachPlaylist'),
    sourcesByTag: (tag, options) => {
      record('sourcesByTag')(tag, options);
      return new Promise((resolve, reject) => tagRequests.push({ tag, resolve, reject }));
    },
    dispose: record('dispose'),
    state: LIVE_STATE,
    videojs: document.createElement('div'),
  };
}

/** The poster the fake poster module gives a public ID: a data URL, so no request leaves the page. */
export const posterUrl = (publicId: string): string =>
  `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg"><title>${publicId}</title></svg>`)}`;

export const fakePosterModule: PosterModule = { posterOf: (_root, publicId) => posterUrl(publicId) };

/** The layers the fake layer module created, in order. */
export const layers: FakeLayer[] = [];

export const fakeLayerModule: LayerModule = {
  createLayer: (init) => {
    const layer = createFakeLayer(init);
    layers.push(layer);
    return layer;
  },
};

/** The small lazy modules the tests use as they are: the option reading and report, the config fetch and the schedule. */
export const realModules = {
  options: () => import('../../../src/shell/read-options.ts'),
  report: () => import('../../../src/core/options/validate.ts'),
  config: () => import('../../../src/core/video-service.ts'),
  schedule: () => import('../../../src/shell/schedule.ts'),
  playlist: () => import('../../../src/shell/playlist.ts'),
};

/**
 * Installs the fake lazy modules. Call it once per file: `load()` keeps a loaded module for the
 * whole page, so a later `setLoaders()` does not replace it.
 */
export function useFakeModules(): void {
  setLoaders({ ...realModules, player: () => Promise.resolve(fakeLayerModule), poster: () => Promise.resolve(fakePosterModule) });
}

/** The options of `player`, once their code loaded. */
export async function optionsOf(player: VideoPlayer): Promise<NormalizedOptions> {
  return vi.waitUntil(() => player.options);
}

/** Clears what the fake modules recorded. */
export function resetFakeModules(): void {
  layers.length = 0;
  journal.length = 0;
  tagRequests.length = 0;
}

/** One video service request, held until the test answers it. */
export interface ServiceRequest {
  readonly url: string;
  readonly signal: AbortSignal | undefined;
  respond(config: object): void;
}

/**
 * Stubs `fetch` (the video service). With `config`, every request answers it at once; without, each
 * request waits for `respond()`. An abort rejects the request, as a real `fetch` does.
 */
export function stubVideoService(config?: object): ServiceRequest[] {
  const requests: ServiceRequest[] = [];
  vi.spyOn(globalThis, 'fetch').mockImplementation(
    (input, init) =>
      new Promise((resolve, reject) => {
        const signal = init?.signal ?? undefined;
        // As the real fetch: an aborted signal rejects, also one aborted before the call
        if (signal?.aborted) reject(signal.reason);
        signal?.addEventListener('abort', () => reject(signal.reason), { once: true });
        const respond = (body: object): void => resolve(Response.json(body));
        requests.push({ url: String(input), signal, respond });
        if (config) respond(config);
      }),
  );
  return requests;
}

/** A container in the page for one test; `cleanPage()` removes it. */
let container: HTMLElement | undefined;
let ids = 0;

export function page(): HTMLElement {
  container ??= document.body.appendChild(document.createElement('div'));
  return container;
}

export function cleanPage(): void {
  container?.remove();
  container = undefined;
}

/** A `<video>` in the page with a unique `id` and the given attributes. */
export function addVideo(attributes: Readonly<Record<string, string>> = {}): HTMLVideoElement {
  const video = document.createElement('video');
  video.id = `video-${++ids}`;
  for (const [name, value] of Object.entries(attributes)) video.setAttribute(name, value);
  return page().appendChild(video);
}

/**
 * Settles in the next task, after every pending promise chain that waits for no I/O. It proves that
 * something did not happen during setup (the shell's setup steps are promise turns, not timers).
 */
export const nextTask = (): Promise<void> => new Promise((resolve) => setTimeout(resolve));

/** Settles with the next `type` event of `player`. Attach it before the event can fire. */
export const nextEvent = <K extends PlayerEventName>(player: VideoPlayer, type: K): Promise<PlayerEvent<K>> =>
  new Promise((resolve) => player.one(type, resolve));
