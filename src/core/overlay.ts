/**
 * The generic overlay (FR-039, `contracts/public-api.md` §5): the public types, when a trigger holds, and the handle
 * the player returns before the overlay exists.
 */

/** A button of a text overlay. */
export interface OverlayAction {
  readonly label: string;
  readonly onClick: () => void;
}

/** Overlay content as text parts: each string is shown as text, never as HTML (FR-030). The image is decorative. */
export interface OverlayText {
  readonly title?: string;
  readonly text?: string;
  /** An image URL. */
  readonly image?: string;
  readonly actions?: readonly OverlayAction[];
}

/**
 * When the overlay shows by itself: from a time on, a number of seconds before the end, at the end, or only on
 * `show()`. It hides again when the condition stops holding (a seek back, or a replay).
 */
export type OverlayTrigger = { readonly at: number } | { readonly beforeEnd: number } | 'ended' | 'manual';

export interface OverlaySpec {
  /** The `id` of the overlay element. */
  readonly id?: string;
  /** An element (inserted as given), a function that makes one on the first show, or text parts. */
  readonly content: HTMLElement | (() => HTMLElement) | OverlayText;
  /** The accessible name of the overlay. Default: the `title` of text content, or the `.media-dialog-title` element in element content. */
  readonly label?: string;
  /** Default `'manual'`. */
  readonly trigger?: OverlayTrigger;
  /** Over the whole video, a band at the bottom, or a card in the bottom corner. Default `'full'`. */
  readonly placement?: 'full' | 'bottom' | 'corner';
  /** A close button and `Escape`; the trigger does not show it again. Default `true`. */
  readonly dismissible?: boolean;
  /** Pauses the video while it shows, and plays it again on close. Default `false`. */
  readonly pausesPlayback?: boolean;
}

/**
 * The spec of the player's own overlays (the upcoming-video card): a title or an action label can also be a node, such
 * as a Video.js text. Not public: integrators give strings.
 */
export type OwnOverlaySpec = Omit<OverlaySpec, 'content'> & {
  readonly content: OverlaySpec['content'] | OwnOverlayText;
  /** A class of the overlay element, for the skin. */
  readonly className?: string;
};

export interface OwnOverlayText extends Omit<OverlayText, 'title' | 'actions'> {
  readonly title?: string | Node;
  readonly actions?: readonly { readonly label: string | Node; readonly onClick: () => void }[];
}

/** An overlay of the current source: removed on the next source and on dispose. */
export interface Overlay {
  show(): void;
  hide(): void;
  remove(): void;
  readonly visible: boolean;
}

/** The playback values a trigger reads. */
export interface PlaybackPosition {
  readonly currentTime: number;
  readonly duration: number;
  readonly ended: boolean;
}

/** Whether `trigger` holds at `position`. A live stream (no finite duration) has no "before the end". */
export function triggerHolds(trigger: OverlayTrigger, { currentTime, duration, ended }: PlaybackPosition): boolean {
  if (trigger === 'manual') return false;
  if (trigger === 'ended') return ended;
  if ('at' in trigger) return currentTime >= trigger.at;
  return Number.isFinite(duration) && !ended && duration - currentTime <= trigger.beforeEnd;
}

/**
 * The handle of an overlay that `created` makes later (the player is not ready, or the overlay code is loading).
 * Calls apply in call order once it exists; `visible` is `false` until then. If it is never made, calls do nothing.
 */
export function deferredOverlay(created: Promise<Overlay>): Overlay {
  let overlay: Overlay | undefined;
  const later = (call: (made: Overlay) => void) => (): void => {
    void created.then(call, () => {});
  };
  later((made) => {
    overlay = made;
  })();
  return {
    show: later((made) => made.show()),
    hide: later((made) => made.hide()),
    remove: later((made) => made.remove()),
    get visible() {
      return overlay?.visible ?? false;
    },
  };
}
