import { warn } from '../core/log.js';
import { parseAttributes, parseAttributeValue, toOptionName, type ParsedAttributes } from '../core/options/attributes.js';
import { normalizeOptions, type NormalizedOptions, type RawOptions } from '../core/options/normalize.js';
import type { PlayerOptions } from '../core/options/types.js';
import type { ServiceConfig } from '../core/video-service.js';
import { environment } from './environment.js';
import { load } from './load-player.js';
import { ELEMENT_TAG, VideoPlayer } from './video-player.js';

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

// Options from `<cld-video-player>` attributes: the kebab-case of any option (contracts/element.md).
function elementAttributes(element: HTMLElement): ParsedAttributes {
  const result: ParsedAttributes = { options: {}, errors: [] };
  for (const { name, value } of element.attributes) {
    if (['id', 'class', 'style'].includes(name) || /^(aria|data)-/.test(name)) continue;
    const option = toOptionName(name);
    try {
      result.options[option] = parseAttributeValue(option, value);
    } catch {
      result.errors.push(`Attribute "${name}" is skipped: its value is not valid JSON.`);
    }
  }
  return result;
}

interface Mounted {
  readonly root: HTMLElement;
  readonly media: HTMLVideoElement;
  readonly attributes: ParsedAttributes;
}

// The root and the media of a new player. A `<video>` gets a wrapper `div.cld-video-player` at its place.
function mount(element: HTMLVideoElement | PlayerHost): Mounted {
  if (isElement(element)) {
    // The v4 root class, on every root (contracts/distribution.md): the skin and the layout use it
    element.classList.add('cld-video-player');
    const media = element.querySelector('video') ?? element.appendChild(document.createElement('video'));
    // The classes of both: the shell sets the skin and fluid classes on the root from the options
    const own = parseAttributes(media.attributes, `${media.className} ${element.className}`);
    const attributes = elementAttributes(element);
    return {
      root: element,
      media,
      attributes: { options: { ...own.options, ...attributes.options }, errors: [...own.errors, ...attributes.errors] },
    };
  }
  const root = document.createElement('div');
  root.className = 'cld-video-player';
  element.replaceWith(root);
  root.append(element);
  return { root, media: element, attributes: parseAttributes(element.attributes, element.className) };
}

/** A started player, and a Promise that settles once its saved configuration applies. */
export interface StartedPlayer {
  readonly player: VideoPlayer;
  readonly applied: Promise<unknown>;
}

/**
 * Creates the player of a `<video>` or `<cld-video-player>`. With `savedConfig`, the profile and
 * per-asset configuration are fetched first and merged under the attributes and options (FR-010).
 */
export function startPlayer(element: HTMLVideoElement | PlayerHost, options: PlayerOptions, savedConfig: boolean): StartedPlayer {
  const { root, media, attributes } = mount(element);
  const env = environment();
  const local = [attributes.options, options as RawOptions];
  const initial = normalizeOptions(local, env);
  if (initial.debug) {
    attributes.errors.forEach(warn);
    // The option report loads in debug mode only; a failed load leaves the player as it is
    void load('report').then(({ debugReport }) => debugReport(...local).forEach(warn), () => {});
  }
  if (!savedConfig && initial.profile) warn('"profile" is ignored by videoPlayer(): use player() or <cld-video-player>.');
  let applied: Promise<unknown> = Promise.resolve();
  // The constructor calls this at once, so `applied` is set before `startPlayer` returns.
  const saved = (signal: AbortSignal): Promise<NormalizedOptions> => {
    // No cookies: the video service answers `Access-Control-Allow-Origin: *`, which blocks a
    // credentialed request, and v4 sent none (log.md §11).
    const { cloud, profile, publicId, type, videoConfig, allowUsageReport = false } = initial;
    // The fetch code loads only here (`player()`, <cld-video-player>), not with `videoPlayer()`.
    // A player disposed while it loads sends no request.
    const request = load('config')
      .then(({ fetchConfig }) =>
        signal.aborted
          ? ({} as ServiceConfig)
          : fetchConfig({ cloud, profile, publicId, type, videoConfig, allowUsageReport }, { signal, onError: initial.debug ? warn : undefined }),
      )
      .then((config) => normalizeOptions([config.playerOptions, config.sourceOptions, ...local], env));
    applied = request;
    return request;
  };
  return { player: new VideoPlayer(root, media, initial, savedConfig ? saved : undefined), applied };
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
