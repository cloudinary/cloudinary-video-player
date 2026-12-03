// The player's own texts as Video.js texts: a `<media-text>` shows its English text until the player locale (the
// `lang` of the player or the page) has a translation for its token, from a Video.js locale pack or `registerI18n`.
// It keeps the English text it had when it first connected: a new text is a new element.

/** The class of a button label that only assistive technology reads (skin CSS). */
export const HIDDEN_LABEL = 'cld-label';

/** A Video.js text with `token` and its English text. */
export function playerText(token: string, english: string, className = ''): HTMLElement {
  const text = Object.assign(document.createElement('media-text'), { className, textContent: english });
  text.setAttribute('token', token);
  return text;
}
