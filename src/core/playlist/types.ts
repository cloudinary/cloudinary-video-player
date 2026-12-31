/**
 * The public playlist types (FR-021, `contracts/public-api.md` §4, data-model §8). An item is the options of one
 * source with its public ID: the player builds each item when it plays it, as `player.source()` does.
 */
import type { SourceOptions } from '../options/types.js';

/** One playlist item: the source options of `player.source()`, with the public ID (or media URL) in them. */
export type PlaylistItem = SourceOptions & { readonly publicId: string };

/** What `playlistitemchanged` carries (v4 shape). */
export interface PlaylistItemChange {
  readonly playlist: Playlist;
  readonly current: PlaylistItem;
  /** The item that `playNext()` goes to, or `null`. */
  readonly next: PlaylistItem | null;
}

/** `player.playlist()`: the playlist of the player, until the next playlist or a `source()` call. */
export interface Playlist<Player = unknown> {
  /** Plays the item at `index`. As every move, it returns the item it goes to, or `null` when it does not move. */
  playAtIndex(index: number): PlaylistItem | null;
  playFirst(): PlaylistItem | null;
  /** Plays the last item. While a list by tag loads, it does nothing (the length is not known). */
  playLast(): PlaylistItem | null;
  /** Plays the next item, or the first one after the last when `repeat` is on. */
  playNext(): PlaylistItem | null;
  /** Plays the previous item. It never wraps. */
  playPrevious(): PlaylistItem | null;
  list(): readonly PlaylistItem[];
  length(): number;
  /** The index of the current item; -1 while a list by tag loads, or when the list is empty. */
  currentIndex(): number;
  currentSource(): PlaylistItem | null;
  /** The player of the playlist. */
  player(): Player;
  repeat(): boolean;
  /** `false`, or seconds after an item ends before the next one plays. */
  autoAdvance(): false | number;
  /** `false`, or seconds before the end of an item to show the next one. */
  presentUpcoming(): false | number;
  setRepeat(repeat: boolean): void;
  /** `true` = 0 seconds. */
  setAutoAdvance(delay: boolean | number): void;
  /** `true` = 10 seconds. */
  setPresentUpcoming(delay: boolean | number): void;
}

/** The playlist as the layer sees it: it adds the controls and the auto-advance until `signal` aborts. */
export interface PlaylistLink extends Playlist {
  /** Aborts when the playlist ends: the next playlist, a `source()` call, or dispose. */
  readonly signal: AbortSignal;
  /** Calls `listener` after each item change and `setRepeat()`, until the playlist ends. */
  onChange(listener: () => void): void;
  /** The item that `playNext()` goes to, or `null`. */
  upcoming(): PlaylistItem | null;
}

/** One resource of a Cloudinary list by tag, with camelCase keys and dates as `Date` (as v4). */
export interface ListResource {
  readonly publicId: string;
  readonly version?: number;
  readonly format?: string;
  readonly width?: number;
  readonly height?: number;
  readonly type?: string;
  readonly createdAt?: Date;
  /** `custom` holds the contextual metadata, for example `title`, `subtitle` and `description`. */
  readonly context?: { readonly custom?: Readonly<Record<string, string>> };
  readonly [key: string]: unknown;
}

/** The options of `sourcesByTag()` and `playlistByTag()` (v4). */
export interface ByTagOptions {
  /** Sorts the resources, as `Array.prototype.sort`. Default: the order of the list. */
  readonly sorter?: (a: ListResource, b: ListResource) => number;
  /** Source options for every item, or a function that gives them per resource. */
  readonly sourceParams?: SourceOptions | ((resource: ListResource) => SourceOptions);
}
