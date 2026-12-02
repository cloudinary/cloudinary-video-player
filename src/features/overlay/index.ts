// The generic overlay (T098, FR-039): `player.addOverlay()` content over the video, under the control bar (S-7), so
// the controls stay usable. Strings are text, never HTML (FR-030). It reuses the skin's dialog classes, so a restyled
// skin restyles it too. The layer loads this chunk on the first `addOverlay()` call.
import { registerIcons } from '@videojs/html/icons';
import { type Overlay, type OwnOverlaySpec, type OwnOverlayText, triggerHolds } from '../../core/overlay.js';
import { closeIcon } from '../../icons/close.js';
import type { FeatureContext } from '../../player/context.js';
import { HIDDEN_LABEL, playerText } from '../shared/text.js';

registerIcons('compat', { close: closeIcon });

const LAYER = 'cld-overlays';

const make = (tag: string, className: string, text?: string | Node): HTMLElement => {
  const element = Object.assign(document.createElement(tag), { className });
  if (text) element.append(text);
  return element;
};

// `type="button"`: never submits a form the integrator put the player in
const button = (className: string, onClick: () => void, text?: string | Node): HTMLButtonElement => {
  const element = Object.assign(make('button', className, text) as HTMLButtonElement, { type: 'button' });
  element.addEventListener('click', onClick);
  return element;
};

/** The parts of a text overlay. The image is decorative (`alt=""`): the title and the text carry the meaning. */
function textParts({ title, text, image, actions = [] }: OwnOverlayText): HTMLElement[] {
  const parts: HTMLElement[] = [];
  if (image) parts.push(Object.assign(make('img', 'cld-overlay-image') as HTMLImageElement, { src: image, alt: '' }));
  if (title) parts.push(make('p', 'media-dialog-title', title));
  if (text) parts.push(make('p', 'media-dialog-description', text));
  if (actions.length) {
    const row = make('div', 'cld-overlay-actions');
    // The skin's dialog button look
    row.append(...actions.map(({ label, onClick }) => button('media-button media-dialog-close', onClick, label)));
    parts.push(row);
  }
  return parts;
}

// The title that names an overlay is found by document ID: unique per overlay
let titles = 0;

/**
 * One overlay for the current source (`signal`). A trigger shows it when its condition starts to hold and hides it
 * when the condition stops; a close by the user (button or `Escape`) is final for the trigger. A `full` overlay
 * takes the focus when the focus is in the player, and gives it back on close.
 */
export function createOverlay({ media, player, signal }: Pick<FeatureContext, 'media' | 'player' | 'signal'>, spec: OwnOverlaySpec): Overlay {
  const { id, content, label, trigger = 'manual', placement = 'full', dismissible = true, pausesPlayback = false } = spec;
  const container = player.querySelector('media-container') as HTMLElement;
  // One layer for all overlays, before the controls: under them in the tab order too
  let layer = container.querySelector(`:scope > .${LAYER}`);
  if (!layer) {
    layer = make('div', LAYER);
    container.insertBefore(layer, container.querySelector(':scope > media-controls'));
  }

  const overlay = make('div', 'cld-overlay');
  overlay.dataset.placement = placement;
  overlay.hidden = true;
  const popup = make('div', 'media-dialog-popup cld-overlay-popup');
  // Not modal: the control bar stays usable over it
  popup.setAttribute('role', 'dialog');
  popup.tabIndex = -1;
  if (id) popup.id = id;
  // As a Video.js dialog, its title names it, also when a locale translates the title: the title of text content, or
  // a `.media-dialog-title` element in element content, once it is in
  const name = (): void => {
    const title = popup.querySelector('.media-dialog-title');
    if (label || !title) return;
    title.id ||= `cld-vp-overlay-title-${++titles}`;
    popup.setAttribute('aria-labelledby', title.id);
  };
  if (label) popup.setAttribute('aria-label', label);
  const text = typeof content === 'function' || content instanceof HTMLElement ? undefined : content;
  if (text) {
    popup.append(...textParts(text));
    name();
  }
  if (placement === 'full') overlay.append(make('div', 'media-dialog-backdrop'));
  overlay.append(popup);
  // The skin's dialog parts show only while open
  for (const part of overlay.children) part.toggleAttribute('data-open', true);
  layer.append(overlay);

  const listening = new AbortController();
  const on = { signal: listening.signal };
  let filled = !!text;
  let dismissed = false;
  let holds = false;
  let pausedByOverlay = false;
  let returnFocus: HTMLElement | null = null;

  const open = (): void => {
    if (!overlay.hidden || !overlay.isConnected) return;
    if (!filled) {
      popup.append(typeof content === 'function' ? content() : (content as HTMLElement));
      filled = true;
      name();
    }
    overlay.hidden = false;
    if (pausesPlayback && !media.paused) {
      media.pause();
      pausedByOverlay = true;
    }
    // Only from inside the player: a trigger never takes the focus from the rest of the page
    const focused = document.activeElement;
    if (placement === 'full' && focused instanceof HTMLElement && player.contains(focused)) {
      returnFocus = focused;
      popup.focus();
    }
  };

  const close = (): void => {
    if (overlay.hidden) return;
    const hadFocus = overlay.contains(document.activeElement);
    overlay.hidden = true;
    if (hadFocus && returnFocus?.isConnected) returnFocus.focus();
    returnFocus = null;
    if (pausedByOverlay && media.paused && !media.ended) void media.play().catch(() => {});
    pausedByOverlay = false;
  };

  const dismiss = (): void => {
    dismissed = true;
    close();
  };

  // No resume: on a source change the media already holds the next source
  const remove = (): void => {
    pausedByOverlay = false;
    close();
    listening.abort();
    overlay.remove();
  };

  if (dismissible) {
    // Video.js has no "Close" text: English until a locale has one
    const closeButton = button('media-button cld-overlay-close', dismiss, playerText('common.close', 'Close', HIDDEN_LABEL));
    const icon = make('media-icon', 'media-button-icon');
    icon.setAttribute('family', 'compat');
    icon.setAttribute('name', 'close');
    closeButton.append(icon);
    popup.prepend(closeButton);
  }

  // Keys and pointers in an overlay are its own: the player's hotkeys and its tap-to-play gesture never act behind it
  overlay.addEventListener('keydown', (event) => {
    event.stopPropagation();
    if (event.key === 'Escape' && dismissible) dismiss();
  });
  for (const type of ['pointerdown', 'pointerup']) overlay.addEventListener(type, (event) => event.stopPropagation());

  signal.addEventListener('abort', remove, { once: true, signal: listening.signal });
  if (signal.aborted) remove();

  const update = (): void => {
    const now = triggerHolds(trigger, media);
    if (now === holds) return;
    holds = now;
    if (!now) close();
    else if (!dismissed) open();
  };
  if (trigger !== 'manual') {
    for (const type of ['timeupdate', 'seeked', 'durationchange', 'ended', 'play']) media.addEventListener(type, update, on);
    update();
  }

  return {
    show: open,
    hide: close,
    remove,
    get visible() {
      return !overlay.hidden && overlay.isConnected;
    },
  };
}
