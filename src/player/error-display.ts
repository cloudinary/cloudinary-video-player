import { I18nController, i18nContext, type PropertyValues, type Text as TextDescriptor, UIElement } from '@videojs/html';
import { abortedText, decodeText, networkText, sourceText, titleText } from '@videojs/html/i18n/text/errors';
import { registerIcons } from '@videojs/html/icons';
import type { PlayerErrorData } from '../core/events.js';
import { infoIcon } from '../icons/info.js';

registerIcons('compat', { info: infoIcon });

/** The error display of one player. The layer shows each public `error` and hides it on a new source or `playing`. */
export interface ErrorDisplay {
  show(error: PlayerErrorData): void;
  hide(): void;
  dispose(): void;
}

const TAG = 'cld-error-display';

// The browser's message for a media error is diagnostic ("MEDIA_ELEMENT_ERROR: Format error"), so these codes
// show the Video.js text, which its locale packs translate. Cloudinary messages are shown as written.
const MEDIA_ERROR_TEXT: Partial<Record<number, TextDescriptor>> = {
  [MediaError.MEDIA_ERR_ABORTED]: abortedText,
  [MediaError.MEDIA_ERR_NETWORK]: networkText,
  [MediaError.MEDIA_ERR_DECODE]: decodeText,
  [MediaError.MEDIA_ERR_SRC_NOT_SUPPORTED]: sourceText,
};

const part = (tag: string, className: string, text = ''): HTMLElement => {
  const element = document.createElement(tag);
  element.className = className;
  element.textContent = text;
  // The skin's dialog classes show a part only while it is open
  element.toggleAttribute('data-open', true);
  return element;
};

/**
 * Replaces `<media-error-dialog>`, which shows only Video.js messages (FR-016). Text only (FR-030): a Cloudinary
 * message can hold a public ID. It reuses the skin's dialog classes, so a restyled skin restyles it too.
 */
class ErrorDisplayElement extends UIElement {
  readonly #i18n = new I18nController(this, i18nContext);
  #error: PlayerErrorData | null = null;
  // What is on screen: the same error again, or an unrelated update, must not announce it again
  #shown = '';
  // The control that had the focus: the CSS hides the controls while the error shows
  #focused: HTMLElement | null = null;

  set error(error: PlayerErrorData | null) {
    this.#error = error;
    this.requestUpdate();
  }

  protected override update(changed: PropertyValues): void {
    super.update(changed);
    const error = this.#error;
    const container = this.parentElement;
    const focused = document.activeElement;
    if (error && this.hidden && focused?.closest('media-controls')?.parentElement === container) {
      this.#focused = focused as HTMLElement;
      container?.focus();
    }
    this.hidden = !error;
    if (!error) {
      this.#shown = '';
      // Unless the viewer moved on
      if (focused === container) this.#focused?.focus();
      this.#focused = null;
      return;
    }
    const t = this.#i18n.value;
    const text = MEDIA_ERROR_TEXT[error.code];
    const title = t(titleText);
    const message = text ? t(text) : error.message;
    if (`${title}\n${message}` === this.#shown) return;
    this.#shown = `${title}\n${message}`;
    const popup = part('div', 'media-dialog-popup');
    popup.setAttribute('role', 'alert');
    const heading = part('p', 'media-dialog-title', title);
    // v4: the info icon before the title
    const icon = Object.assign(document.createElement('media-icon'), { className: 'cld-error-display-icon' });
    icon.setAttribute('family', 'compat');
    icon.setAttribute('name', 'info');
    heading.prepend(icon);
    popup.append(heading, part('p', 'media-dialog-description cld-error-display-message', message));
    // New nodes for each error: screen readers announce an inserted alert more reliably than changed text
    this.replaceChildren(part('div', 'media-dialog-backdrop'), popup);
  }
}

if (!customElements.get(TAG)) customElements.define(TAG, ErrorDisplayElement);

/** Adds a hidden error display to `container`, the skin's `<media-container>` (its tokens, and fullscreen). */
export function createErrorDisplay(container: HTMLElement): ErrorDisplay {
  const element = document.createElement(TAG) as ErrorDisplayElement;
  element.className = 'cld-error-display';
  element.hidden = true;
  container.append(element);
  return {
    show: (error) => {
      element.error = error;
    },
    hide: () => {
      element.error = null;
    },
    // The element destroys itself once disconnected (UIElement)
    dispose: () => element.remove(),
  };
}
