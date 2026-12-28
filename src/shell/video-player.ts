import { ERROR_CODE } from '../core/errors.js';
import type { PlayerEventMap, PlayerEventName } from '../core/events.js';
import { warn } from '../core/log.js';
import { MUTED_VOLUME } from '../core/options/defaults.js';
import type { NormalizedOptions } from '../core/options/normalize.js';
import type { SourceOptions } from '../core/options/types.js';
import { deferredOverlay, type Overlay, type OverlaySpec } from '../core/overlay.js';
import type { PlaylistOptions } from '../core/playlist/state.js';
import type { ByTagOptions, Playlist, PlaylistItem } from '../core/playlist/types.js';
import { whenLoadable } from './gate.js';
import { SKINS, setBox, setSkin as applySkin, type Skin } from './layout.js';
import { removeLazyCover, whenActivated } from './lazy.js';
import { load } from './load-player.js';
import type { PlaylistController } from './playlist.js';
import { paintPoster } from './poster.js';
import type { Emit, Layer, LayerModule, LayerState } from './types.js';

/** The tag of the custom element (contracts/element.md). */
export const ELEMENT_TAG = 'cld-video-player';

/** What a handler gets (v4 `VideoPlayerEvent`). */
export interface PlayerEvent<K extends PlayerEventName = PlayerEventName> {
  readonly type: K;
  readonly Player: VideoPlayer;
  readonly eventData: PlayerEventMap[K];
}

/** A handler gets the `eventData` as its second argument too, as v4 handlers did (`(event, data)`). */
export type PlayerEventHandler<K extends PlayerEventName = PlayerEventName> = (event: PlayerEvent<K>, eventData: PlayerEventMap[K]) => void;

interface Listener {
  readonly handler: PlayerEventHandler;
  /** From `one()`. */
  readonly once: boolean;
}

const ignore = (): void => {};

const FILES_FAILED = 'The player files did not load';

/** A source as v4 took it: a public ID or URL, or the source options with `publicId` in them. */
export type SourceInput = string | (SourceOptions & { readonly publicId: string });

/**
 * Reads the options, whose code loads on demand: `local` without the saved configuration, `applied` with it.
 * `signal` aborts on dispose.
 */
export type StartOptions = (signal: AbortSignal) => { readonly local: Promise<NormalizedOptions>; readonly applied: Promise<NormalizedOptions> };

/**
 * The public player (contracts/public-api.md). It lives in the shell: calls made before the layer
 * loads are queued and replayed at `ready`, listeners are attached at once, and getters answer from
 * what is already known.
 */
export class VideoPlayer {
  #options: NormalizedOptions | undefined;
  readonly #root: HTMLElement;
  readonly #media: HTMLVideoElement;
  /** Event name → its listeners, in the order they came. `on()` and `one()` of the same handler are two listeners. */
  readonly #listeners = new Map<string, Set<Listener>>();
  #queue: Array<(layer: Layer) => void> = [];
  /** Lazy code that later calls wait for, so the queue keeps call order (the playlist code). */
  #pending = 0;
  /** While set, `#run` collects calls here: they go into the queue slot of the call that waited for code. */
  #capture: Array<(layer: Layer) => void> | null = null;
  #layer: Layer | undefined;
  #disposed = false;
  #publicId = '';
  /** The options of the last `source()` call: its poster waits for the player options. */
  #own: SourceOptions | undefined;
  #playlist: PlaylistController<VideoPlayer> | null = null;
  /** Settles once the playlist code loaded and the last started playlist exists (or was ended). */
  #playlistLoading: Promise<unknown> | null = null;
  /** Changes when a playlist ends, so a playlist whose code arrives later does not start. */
  #playlistGeneration = 0;
  /** The skin of `setSkin()`, over the options. */
  #skin: Skin | undefined;
  readonly #abort = new AbortController();
  #requestLoad = (): void => {};
  /** Settles on `loadPlayer()`: it opens the lazy and schedule gates. */
  readonly #loadRequested = this.#nextLoadRequest();
  /** The `reject` of each Promise that waits for the layer: a failed start and `dispose()` call them. */
  readonly #waiting = new Set<(reason: Error) => void>();
  /** Why the layer will never come: the start failed for good, or `dispose()`. */
  #dead: Error | undefined;
  /** Whether `source()` or a playlist replaced the source of the options. */
  #replaced = false;

  /** Whether the viewer clicked the player before its options were known. */
  #clicked = false;

  /**
   * Created by the factories and `<cld-video-player>`, not by integrators. The layer loads after the
   * options apply, once the gate opens (lazy mode, schedules).
   */
  constructor(root: HTMLElement, media: HTMLVideoElement, options: StartOptions) {
    this.#root = root;
    this.#media = media;
    void this.#start(options);
  }

  // The options in effect. The layout first: a waiting player (saved configuration, lazy, schedule) keeps its size (v4)
  #apply(options: NormalizedOptions): void {
    this.#options = options;
    this.#publicId ||= options.publicId ?? '';
    setBox(this.#root, options);
  }

  async #start(start: StartOptions): Promise<void> {
    const signal = this.#abort.signal;
    let failure = FILES_FAILED;
    try {
      const { local, applied: all } = start(signal);
      this.#root.addEventListener('click', () => (this.#clicked = true), { once: true, signal });
      // With the options code, not after it: the poster needs both
      load('poster').catch(() => {});
      // Both handlers at once: `player()` waits for the same Promise, and gets a player with its options
      const [, applied] = await Promise.all([
        local.then((options) => {
          if (this.#disposed) return;
          this.#apply(options);
          this.#paintPoster();
        }),
        all.then((options) => {
          if (!this.#disposed) this.#apply(options);
          return options;
        }),
      ]);
      if (this.#disposed) return;
      applySkin(this.#root, this.getSkin(), applied.colors);
      // A click made before the lazy play button shows is a click on it; it does not open a schedule
      if (this.#clicked && !applied.schedule) this.#requestLoad();
      // A click on the lazy play button asks to play too: queued, it runs at `ready`
      if (await whenLoadable(this.#root, applied, signal, this.#loadRequested)) this.play();
      const module = await this.#loadLayer(applied, signal);
      if (this.#disposed) return;
      failure = 'The player did not start';
      const layer = module.createLayer({ root: this.#root, media: this.#media, options: applied, emit: this.#emit, replaced: this.#replaced });
      this.#layer = layer;
      removeLazyCover(this.#root);
      this.#emit('playerload');
      this.#flush();
      this.#emit('ready');
    } catch (error) {
      if (this.#disposed) return;
      removeLazyCover(this.#root);
      this.#fail(error, failure);
      this.#dead = new Error(`cloudinary: ${failure}`, { cause: error });
    }
  }

  // A failed load leaves the poster with the lazy play button: a click tries again, and plays. A player with no controls
  // and no lazy mode gets no button. `loadPlayer()` tries again for every player.
  async #loadLayer(options: NormalizedOptions, signal: AbortSignal): Promise<LayerModule> {
    for (;;) {
      try {
        return await load('player');
      } catch (error) {
        if (this.#disposed) throw error;
        const focused = this.#root.contains(document.activeElement);
        removeLazyCover(this.#root);
        const requested = this.#nextLoadRequest();
        // Only a click tries again, not a scroll
        const lazy = { ...Object(options.lazy), loadOnScroll: false };
        const retry = Promise.race([
          options.lazy || options.controls ? whenActivated(this.#root, lazy, signal) : requested,
          requested.then(() => !!options.lazy),
        ]);
        if (focused) this.#root.querySelector<HTMLElement>('.cld-lazy-play')?.focus();
        this.#fail(error, FILES_FAILED);
        if (await retry) this.play();
      }
    }
  }

  #fail(error: unknown, message: string): void {
    console.error(error);
    this.#stopWaiting(new Error(`cloudinary: ${message}`, { cause: error }));
    this.#emit('error', { code: ERROR_CODE.CUSTOM, message });
  }

  #nextLoadRequest(): Promise<void> {
    return new Promise((resolve) => {
      this.#requestLoad = resolve;
    });
  }

  // A Promise that a failed start and `dispose()` reject. After a dispose, a caller that ignores it gets no unhandled rejection.
  #wait<T>(executor: (resolve: (value: T) => void, reject: (reason: unknown) => void) => void): Promise<T> {
    let stop: (reason: Error) => void = ignore;
    const promise = new Promise<T>((resolve, reject) => {
      stop = reject;
      if (this.#dead) reject(this.#dead);
      else executor(resolve, reject);
    });
    this.#waiting.add(stop);
    void promise.finally(() => this.#waiting.delete(stop)).catch(ignore);
    return this.#quietOnDispose(promise);
  }

  #quietOnDispose<T>(promise: Promise<T>): Promise<T> {
    this.#abort.signal.addEventListener('abort', () => promise.catch(ignore), { once: true });
    return promise;
  }

  #stopWaiting(reason: Error): void {
    for (const stop of this.#waiting) stop(reason);
    this.#waiting.clear();
  }

  // Once the options are known and before the layer only: the layer shows the poster of every later source
  #paintPoster(): void {
    const publicId = this.#publicId;
    if (!publicId || !this.#options || this.#layer) return;
    paintPoster(this.#root, this.#media, publicId, this.#own, this.#options, () => !this.#layer && !this.#disposed && this.#publicId === publicId);
  }

  readonly #emit: Emit = (type, ...args) => {
    const [eventData] = args;
    const listeners = this.#listeners.get(type);
    // A copy: a listener that a handler adds waits for the next event
    const current = [...(listeners ?? [])];
    for (const listener of current) {
      if (listener.once) listeners?.delete(listener);
      try {
        listener.handler({ type, Player: this, eventData } as PlayerEvent, eventData);
      } catch (error) {
        reportError(error);
      }
    }
    // <cld-video-player> re-dispatches every public event as a DOM event (contracts/element.md)
    if (this.#root.localName === ELEMENT_TAG) this.#root.dispatchEvent(new CustomEvent(type, { detail: eventData }));
  };

  // Runs `call` now when the layer is ready, else at `ready`, in call order.
  #run(call: (layer: Layer) => void): this {
    if (this.#capture) this.#capture.push(call);
    else if (this.#layer && !this.#pending) call(this.#layer);
    else if (!this.#disposed) this.#queue.push(call);
    return this;
  }

  // Runs the queue once the layer is ready and no lazy code is pending
  #flush(): void {
    const layer = this.#layer;
    if (!layer || this.#pending) return;
    const queue = this.#queue;
    this.#queue = [];
    for (const call of queue) {
      try {
        call(layer);
      } catch (error) {
        // A call that throws never stops the next ones, nor `ready`
        reportError(error);
      }
    }
  }

  #get<K extends keyof LayerState>(key: K, known: LayerState[K]): LayerState[K] {
    return this.#layer ? this.#layer.state[key] : known;
  }

  /** The options in effect: frozen, read-only. `undefined` until the options code loads, so use them from `ready`. */
  get options(): NormalizedOptions | undefined {
    return this.#options;
  }

  /** The Video.js 10 player element (FR-035): an escape hatch, `undefined` before `ready`. */
  get videojs(): HTMLElement | undefined {
    return this.#layer?.videojs;
  }

  /** Listens to an event, or to each event of a list (v4). */
  on<K extends PlayerEventName>(type: K | readonly K[], handler: PlayerEventHandler<K>): this {
    return this.#listen(type, handler, false);
  }

  /** As `on()`, for the next event only: with a list, for the next event of each name. */
  one<K extends PlayerEventName>(type: K | readonly K[], handler: PlayerEventHandler<K>): this {
    return this.#listen(type, handler, true);
  }

  #listen<K extends PlayerEventName>(type: K | readonly K[], handler: PlayerEventHandler<K>, once: boolean): this {
    for (const name of [type].flat()) {
      const listeners = this.#listeners.get(name) ?? new Set();
      this.#listeners.set(name, listeners);
      // As the DOM: the same listener added again is one listener
      if (![...listeners].some((listener) => listener.handler === handler && listener.once === once)) {
        listeners.add({ handler: handler as PlayerEventHandler, once });
      }
    }
    return this;
  }

  /** Removes `handler`, or every handler of `type` when `handler` is not given. */
  off<K extends PlayerEventName>(type: K | readonly K[], handler?: PlayerEventHandler<K>): this {
    for (const name of [type].flat()) {
      const listeners = this.#listeners.get(name);
      for (const listener of listeners ?? []) if (!handler || listener.handler === handler) listeners?.delete(listener);
    }
    return this;
  }

  trigger<K extends PlayerEventName>(type: K, eventData?: PlayerEventMap[K]): this {
    (this.#emit as (type: K, eventData?: PlayerEventMap[K]) => void)(type, eventData);
    return this;
  }

  /** Loads a source. The last call wins; an earlier load stops. It ends the playlist. */
  source(source: SourceInput, options?: SourceOptions): this {
    const [publicId, own] = typeof source === 'string' ? [source, options] : [source.publicId, { ...source, ...options }];
    this.#endPlaylist();
    this.#willLoad(publicId, own);
    return this.#run((layer) => layer.source(publicId, own));
  }

  // The public ID at once, and the poster before the layer: the layer shows the poster of every later source
  #willLoad(publicId: string, own: SourceOptions | undefined): void {
    this.#replaced = true;
    this.#publicId = publicId;
    this.#own = own;
    this.#paintPoster();
  }

  /** The playlist (FR-021), or `null`: it ends on the next playlist, a `source()` call and dispose. */
  playlist(): Playlist<VideoPlayer> | null;
  /** Plays `sources` as a playlist: the first one loads. */
  playlist(sources: readonly SourceInput[], options?: PlaylistOptions): this;
  playlist(sources?: readonly SourceInput[], options?: PlaylistOptions): Playlist<VideoPlayer> | null | this {
    if (!sources) return this.#playlist;
    const items = sources.map((source) => (typeof source === 'string' ? { publicId: source } : source));
    void this.#startPlaylist(options, (playlist) => playlist.ready(items));
    return this;
  }

  /**
   * Plays the videos with `tag` as a playlist (the cloud must allow the "Resource list" type). The playlist exists
   * once its code loads: `playNext()` and the other moves wait for the list. Rejects, and ends the playlist, when no list comes.
   */
  playlistByTag(tag: string, options: PlaylistOptions & ByTagOptions = {}): Promise<this> {
    const started = this.#startPlaylist(options);
    const ready = Promise.all([started, this.sourcesByTag(tag, options)]).then(
      ([playlist, items]) => {
        playlist?.ready(items);
        return this;
      },
      (error: unknown) =>
        started.then((playlist) => {
          if (playlist && this.#playlist === playlist) this.#endPlaylist();
          throw error;
        }),
    );
    return this.#quietOnDispose(ready);
  }

  /** The playlist items of the videos with `tag`, as `playlist()` takes them (v4). */
  sourcesByTag(tag: string, options?: ByTagOptions): Promise<PlaylistItem[]> {
    return this.#wait((resolve, reject) => this.#run((layer) => void layer.sourcesByTag(tag, options).then(resolve, reject)));
  }

  /** Plays the next playlist item; while a list by tag loads, it waits for the list. */
  playNext(): this {
    return this.#withPlaylist((playlist) => playlist.playNext());
  }

  playPrevious(): this {
    return this.#withPlaylist((playlist) => playlist.playPrevious());
  }

  // A move of the playlist, also one made while the playlist code loads
  #withPlaylist(move: (playlist: PlaylistController<VideoPlayer>) => void): this {
    if (this.#playlistLoading) void this.#playlistLoading.then(() => this.#playlist && move(this.#playlist));
    else if (this.#playlist) move(this.#playlist);
    return this;
  }

  /**
   * Starts a playlist once its code loads (`esm/playlist.js`, only for pages with a playlist). Calls made
   * meanwhile wait: the playlist calls keep the queue slot of this call. Settles with `null` when the playlist
   * ended first, the player was disposed, or the code did not load.
   */
  #startPlaylist(
    options: PlaylistOptions = {},
    init?: (playlist: PlaylistController<VideoPlayer>) => void,
  ): Promise<PlaylistController<VideoPlayer> | null> {
    this.#endPlaylist();
    const generation = this.#playlistGeneration;
    const slot = (): void => {};
    let calls: Array<(layer: Layer) => void> = [];
    this.#queue.push(slot);
    this.#pending++;
    const loading = load('playlist')
      .then(
        ({ PlaylistController }) => {
          if (this.#disposed || generation !== this.#playlistGeneration) return null;
          this.#capture = calls;
          try {
            const playlist = this.#createPlaylist(PlaylistController, options);
            init?.(playlist);
            return playlist;
          } finally {
            this.#capture = null;
          }
        },
        (error: unknown) => {
          calls = [];
          console.error(error);
          this.#emit('error', { code: ERROR_CODE.CUSTOM, message: FILES_FAILED });
          return null;
        },
      )
      .finally(() => {
        const at = this.#queue.indexOf(slot);
        if (at >= 0) this.#queue.splice(at, 1, ...calls);
        this.#pending--;
        if (this.#playlistLoading === loading) this.#playlistLoading = null;
        this.#flush();
      });
    this.#playlistLoading = loading;
    return loading;
  }

  #createPlaylist(Controller: typeof PlaylistController, options: PlaylistOptions): PlaylistController<VideoPlayer> {
    // Queued player calls: in call order with the others, and none once the playlist ended
    const playlist: PlaylistController<VideoPlayer> = new Controller(
      {
        player: this,
        load: (item, play, change) => {
          this.#willLoad(item.publicId, item);
          this.#run((layer) => {
            if (playlist.signal.aborted) return;
            layer.source(item.publicId, item);
            if (play) layer.play();
            this.#emit('playlistitemchanged', change);
          });
        },
        created: () =>
          this.#run(() => {
            if (!playlist.signal.aborted) this.#emit('playlistcreated');
          }),
      },
      options,
    );
    this.#playlist = playlist;
    this.#run((layer) => {
      if (!playlist.signal.aborted) layer.attachPlaylist(playlist);
    });
    return playlist;
  }

  #endPlaylist(): void {
    this.#playlistGeneration++;
    this.#playlist?.end();
    this.#playlist = null;
  }

  play(): this {
    return this.#run((layer) => layer.play());
  }

  pause(): this {
    return this.#run((layer) => layer.pause());
  }

  /** Pauses and goes back to the start. */
  stop(): this {
    return this.#run((layer) => layer.stop());
  }

  mute(): this {
    return this.#run((layer) => layer.setMuted(true));
  }

  unmute(): this {
    return this.#run((layer) => layer.setMuted(false));
  }

  setVolume(volume: number): this {
    return this.#run((layer) => layer.setVolume(volume));
  }

  seek(time: number): this {
    return this.#run((layer) => layer.seek(time));
  }

  setLoop(loop: boolean): this {
    return this.#run((layer) => layer.setLoop(loop));
  }

  setControls(controls: boolean): this {
    return this.#run((layer) => layer.setControls(controls));
  }

  /**
   * Loads a lazy or scheduled player now (v4). A lazy player then plays, as on a click of its poster; a
   * scheduled one does not. After a failed load it tries again. Settles at `ready`, at once when the player is already
   * ready; rejects when the player files do not load or `dispose()` comes first.
   */
  loadPlayer(): Promise<void> {
    this.#requestLoad();
    return this.#layer ? Promise.resolve() : this.#wait((resolve) => this.one('ready', () => resolve()));
  }

  setFluid(fluid: boolean): this {
    return this.#run((layer) => layer.setFluid(fluid));
  }

  /** Switches the skin at once, also before `ready` (v4 `skin(name)`). The `colors` option stays. */
  setSkin(skin: Skin): this {
    if (!SKINS.includes(skin)) {
      warn(`Skin "${String(skin)}" is ignored: use "dark" or "light".`);
      return this;
    }
    this.#skin = skin;
    applySkin(this.#root, skin);
    return this;
  }

  /** Fullscreen. */
  maximize(): this {
    return this.#run((layer) => layer.maximize());
  }

  exitMaximize(): this {
    return this.#run((layer) => layer.exitMaximize());
  }

  /**
   * Content over the video (FR-039), for the current source: the next source and `dispose()` remove it. The handle
   * works at once; before `ready` and while the overlay code loads, its calls wait.
   */
  addOverlay(spec: OverlaySpec): Overlay {
    return deferredOverlay(new Promise((resolve) => this.#run((layer) => resolve(layer.addOverlay(spec)))));
  }

  /** The root element: `<cld-video-player>`, or the wrapper around the `<video>`. */
  el(): HTMLElement {
    return this.#root;
  }

  currentPublicId(): string {
    return this.#get('currentPublicId', this.#publicId);
  }

  currentSourceUrl(): string {
    return this.#get('currentSourceUrl', '');
  }

  currentPoster(): string {
    // The poster the shell painted (empty until the poster module answers)
    return this.#get('currentPoster', this.#media.poster);
  }

  duration(): number {
    return this.#get('duration', Number.NaN);
  }

  getCurrentTime(): number {
    return this.#get('currentTime', 0);
  }

  getVolume(): number {
    return this.#get('volume', this.#options?.muted ? MUTED_VOLUME : 1);
  }

  isMuted(): boolean {
    return this.#get('muted', this.#options?.muted ?? false);
  }

  isMaximized(): boolean {
    return this.#get('maximized', false);
  }

  isLooping(): boolean {
    return this.#get('loop', this.#options?.loop ?? false);
  }

  hasControls(): boolean {
    return this.#get('controls', this.#options?.controls ?? false);
  }

  isFluid(): boolean {
    return this.#get('fluid', this.#options?.fluid ?? false);
  }

  getSkin(): Skin {
    return this.#skin ?? this.#options?.skin ?? 'dark';
  }

  /** Stops setup or playback, drops queued calls and listeners. Calling it again does nothing. */
  dispose(): void {
    if (this.#disposed) return;
    this.#disposed = true;
    this.#abort.abort();
    this.#endPlaylist();
    this.#queue = [];
    this.#layer?.dispose();
    this.#layer = undefined;
    // The wrapper around a <video> goes with it, as in v4; a <cld-video-player> belongs to the page.
    if (this.#root.localName !== ELEMENT_TAG) this.#root.remove();
    this.#emit('dispose');
    this.#listeners.clear();
    this.#dead = new DOMException('cloudinary: the player was disposed', 'AbortError');
    this.#stopWaiting(this.#dead);
  }
}
