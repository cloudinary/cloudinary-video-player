import { warn } from '../core/log.js';
import type { NormalizedOptions } from '../core/options/normalize.js';
import type { PlayerOptions } from '../core/options/types.js';
import { setBox } from './layout.js';
import { load } from './load-player.js';
import type { Attribute, GivenOptions, ReadOptions } from './read-options.js';
import type { ConfigModule } from './types.js';
import { ELEMENT_TAG, VideoPlayer, type StartOptions } from './video-player.js';

/** An element ID (with or without `#`), a `<video>`, or a `<cld-video-player>`. */
export type PlayerTarget = string | HTMLVideoElement | HTMLElement;

/** The third factory argument: called once the player is ready. */
export type ReadyCallback = (player: VideoPlayer) => void;

type PlayerHost = HTMLElement & { readonly player?: VideoPlayer };

const isElement = (element: Element | null): element is PlayerHost => element?.localName === ELEMENT_TAG;

function resolveTarget(target: PlayerTarget): HTMLVideoElement | PlayerHost {
  const element = typeof target === 'string' ? document.getElementById(target.replace(/^#/, '')) : target;
  if (element instanceof HTMLVideoElement || isElement(element)) return element;
  throw new Error(`cloudinary: element "${typeof target === 'string' ? target : target.id}" not found or not a video element`);
}

// The root and the media of a new player. A `<video>` gets a wrapper `div.cld-video-player` at its place.
function mount(element: HTMLVideoElement | PlayerHost): { readonly root: HTMLElement; readonly media: HTMLVideoElement } {
  if (isElement(element)) {
    // The v4 root class, on every root (contracts/distribution.md): the skin and the layout use it
    element.classList.add('cld-video-player');
    return { root: element, media: element.querySelector('video') ?? element.appendChild(document.createElement('video')) };
  }
  const root = document.createElement('div');
  root.className = 'cld-video-player';
  element.replaceWith(root);
  root.append(element);
  return { root, media: element };
}

const attributesOf = (element: Element): Attribute[] => Array.from(element.attributes, ({ name, value }) => ({ name, value }));

// The box before the options code loads, so the page does not shift: the size as it is most often given.
// The normalized options set it again.
function setGivenBox(root: HTMLElement, element: HTMLElement, options: PlayerOptions): void {
  const attribute = (name: string): string | undefined => element.getAttribute(name) ?? undefined;
  setBox(root, {
    width: Number(attribute('width')),
    height: Number(attribute('height')),
    aspectRatio: attribute('aspect-ratio') ?? attribute('data-cld-aspect-ratio'),
    ...options,
  });
}

// Whether the given options can hold the player back. By name only, before the options code loads: a wrong guess
// changes when the player files load, not when the player starts.
const mayWait = ({ media, element, options }: GivenOptions): boolean =>
  /lazy|schedule|source/i.test([...media, ...element].map(({ name }) => name).concat(Object.keys(options)).join());

/** A started player, and a Promise that settles once its options (with the saved configuration) apply. */
export interface StartedPlayer {
  readonly player: VideoPlayer;
  readonly applied: Promise<unknown>;
}

/**
 * Creates the player of a `<video>` or `<cld-video-player>`. Its options are read once their code loads. With
 * `savedConfig`, the profile and per-asset configuration are then fetched and merged under them (FR-010).
 */
export function startPlayer(element: HTMLVideoElement | PlayerHost, options: PlayerOptions, savedConfig: boolean): StartedPlayer {
  const { root, media } = mount(element);
  const given: GivenOptions = {
    media: attributesOf(media),
    element: root === element ? attributesOf(element) : [],
    className: `${media.className} ${element.className}`,
    options: { ...options },
  };
  setGivenBox(root, element, options);
  let applied: Promise<unknown> = Promise.resolve();
  // The constructor calls this at once, so `applied` is set before `startPlayer` returns.
  const start: StartOptions = (signal) => {
    const read = load('options').then(({ readOptions }) => readOptions(given));
    void read.then((result) => report(result, savedConfig), () => {});
    const local = read.then((result) => result.options);
    // The player files with the options code, not after it. In a microtask: a player disposed at once loads nothing
    if (!savedConfig && !mayWait(given)) queueMicrotask(() => signal.aborted || load('player').catch(() => {}));
    // The fetch code loads only here (`player()`, <cld-video-player>), not with `videoPlayer()`
    const all = savedConfig ? Promise.all([read, load('config')]).then(([result, config]) => withSavedConfig(result, config, signal)) : local;
    applied = all;
    return { local, applied: all };
  };
  return { player: new VideoPlayer(root, media, start), applied };
}

function report({ options, layers, errors }: ReadOptions, savedConfig: boolean): void {
  if (options.debug) {
    errors.forEach(warn);
    // The option report loads in debug mode only; a failed load leaves the player as it is
    void load('report').then(({ debugReport }) => debugReport(...layers).forEach(warn), () => {});
  }
  if (!savedConfig && options.profile) warn('"profile" is ignored by videoPlayer(): use player() or <cld-video-player>.');
}

async function withSavedConfig(read: ReadOptions, { fetchConfig }: ConfigModule, signal: AbortSignal): Promise<NormalizedOptions> {
  // A player disposed while the code loads sends no request
  if (signal.aborted) return read.options;
  // No cookies: the video service answers `Access-Control-Allow-Origin: *`, which blocks a
  // credentialed request, and v4 sent none (log.md §11).
  const { cloud, profile, publicId, type, videoConfig, allowUsageReport = false, debug } = read.options;
  const config = await fetchConfig({ cloud, profile, publicId, type, videoConfig, allowUsageReport }, { signal, onError: debug ? warn : undefined });
  return read.withSaved(config);
}

/** The player of a `<video>` (or a `<cld-video-player>`'s player), at once. No saved configuration (v4). */
export function videoPlayer(target: PlayerTarget, options: PlayerOptions = {}, ready?: ReadyCallback): VideoPlayer {
  const element = resolveTarget(target);
  const player = isElement(element) ? element.player : startPlayer(element, options, false).player;
  if (!player) throw new Error(`cloudinary: element "${element.id}" is not connected`);
  // An element player can be ready already: `ready` does not fire again
  if (ready && player.videojs) queueMicrotask(() => ready(player));
  else if (ready) player.one('ready', () => ready(player));
  return player;
}

/** One player per element that matches `selector`. */
export function videoPlayers(selector: string, options?: PlayerOptions, ready?: ReadyCallback): VideoPlayer[] {
  return [...document.querySelectorAll<HTMLVideoElement>(selector)].map((element) => videoPlayer(element, options, ready));
}

/** The player of a `<video>`, after its saved profile or per-asset configuration applies (`videoConfig`). */
export async function player(target: PlayerTarget, options: PlayerOptions = {}, ready?: ReadyCallback): Promise<VideoPlayer> {
  const element = resolveTarget(target);
  if (isElement(element)) return videoPlayer(element, options, ready);
  const started = startPlayer(element, options, true);
  if (ready) started.player.one('ready', () => ready(started.player));
  await started.applied;
  return started.player;
}

/** `player()` for each element that matches `selector`. */
export function players(selector: string, options?: PlayerOptions, ready?: ReadyCallback): Promise<VideoPlayer[]> {
  return Promise.all([...document.querySelectorAll<HTMLVideoElement>(selector)].map((element) => player(element, options, ready)));
}
