/**
 * The playlist object (`contracts/public-api.md` §4), a lazy module (`esm/playlist.js`): the shell loads it on the first
 * playlist call, also before `ready`; the layer adds the controls and the auto-advance (`Layer.attachPlaylist`).
 */
import { type PlaylistOptions, PlaylistState } from '../core/playlist/state.js';
import type { Playlist, PlaylistItem, PlaylistItemChange, PlaylistLink } from '../core/playlist/types.js';

/** What the player does for its playlist. */
export interface PlaylistHost<Player> {
  /** The public player (`player()`). */
  readonly player: Player;
  /** Loads `item`, plays it when `play`, then emits `playlistitemchanged` with `change`: in call order with the player's other calls. */
  load(item: PlaylistItem, play: boolean, change: PlaylistItemChange): void;
  /** Emits `playlistcreated`, in call order. */
  created(): void;
}

export class PlaylistController<Player = unknown> implements PlaylistLink, Playlist<Player> {
  readonly #host: PlaylistHost<Player>;
  readonly #state: PlaylistState<PlaylistItem>;
  readonly #ended = new AbortController();
  readonly #listeners = new Set<() => void>();

  /** A playlist that waits for its items (`ready()`); moves until then are queued. */
  constructor(host: PlaylistHost<Player>, options: PlaylistOptions = {}) {
    this.#host = host;
    this.#state = new PlaylistState(options);
  }

  get signal(): AbortSignal {
    return this.#ended.signal;
  }

  /** Ends the playlist: its handle does nothing after this. */
  end(): void {
    this.#ended.abort();
    this.#listeners.clear();
  }

  /** Sets the items, loads the first one (or plays the one the queued moves went to), then `playlistcreated`. */
  ready(items: readonly PlaylistItem[]): void {
    if (this.signal.aborted) return;
    this.#go(this.#state.ready(items));
    this.#host.created();
  }

  // Loads the current item, and plays it after a move (as v4: the first item only loads)
  #go(play: boolean): void {
    const current = this.currentSource();
    if (!current) return;
    this.#host.load(current, play, { playlist: this, current, next: this.upcoming() });
    this.#changed();
  }

  // An ended playlist keeps its last item: the handle no longer moves
  #move(move: () => boolean): PlaylistItem | null {
    if (this.signal.aborted || !move()) return null;
    this.#go(true);
    return this.currentSource();
  }

  #changed(): void {
    for (const listener of this.#listeners) listener();
  }

  onChange(listener: () => void): void {
    if (!this.signal.aborted) this.#listeners.add(listener);
  }

  upcoming(): PlaylistItem | null {
    return this.#state.upcoming();
  }

  playAtIndex(index: number): PlaylistItem | null {
    return this.#move(() => this.#state.playAt(index));
  }

  playFirst(): PlaylistItem | null {
    return this.playAtIndex(0);
  }

  playLast(): PlaylistItem | null {
    return this.playAtIndex(this.length() - 1);
  }

  playNext(): PlaylistItem | null {
    return this.#move(() => this.#state.next());
  }

  playPrevious(): PlaylistItem | null {
    return this.#move(() => this.#state.previous());
  }

  list(): readonly PlaylistItem[] {
    return this.#state.items;
  }

  length(): number {
    return this.#state.items.length;
  }

  currentIndex(): number {
    return this.#state.index;
  }

  currentSource(): PlaylistItem | null {
    return this.#state.items[this.#state.index] ?? null;
  }

  player(): Player {
    return this.#host.player;
  }

  repeat(): boolean {
    return this.#state.repeat;
  }

  autoAdvance(): false | number {
    return this.#state.autoAdvance;
  }

  presentUpcoming(): false | number {
    return this.#state.presentUpcoming;
  }

  setRepeat(repeat: boolean): void {
    this.#state.setOptions({ repeat });
    this.#changed();
  }

  setAutoAdvance(delay: boolean | number): void {
    this.#state.setOptions({ autoAdvance: delay });
  }

  setPresentUpcoming(delay: boolean | number): void {
    this.#state.setOptions({ presentUpcoming: delay });
  }
}
