import { loadCss } from './context.js';

/** The skin's own font (`src/skins/v4/font.css`), shipped with the player: no request to another host (SC-013). */
const DEFAULT_FONT = 'Inter';
const FALLBACK = 'ui-sans-serif, system-ui, sans-serif';

/** Loads `fontFace` from Google Fonts, as v4 did, unless the player ships it (Inter) or it is the page's (`inherit`). */
export function loadFont(fontFace: string): void {
  if (fontFace === DEFAULT_FONT || fontFace === 'inherit') return;
  // A failed request leaves the fallback fonts
  loadCss(`https://fonts.googleapis.com/css2?family=${encodeURIComponent(fontFace).replace(/%20/g, '+')}&display=swap`).catch(() => {});
}

/**
 * `fontFace` (FR-041). Another name loads that font from Google Fonts, as in v4, in place of Inter; `inherit` takes
 * the font of the page around the player (v4).
 */
export function setFont(root: HTMLElement, fontFace: string = DEFAULT_FONT): void {
  if (fontFace === DEFAULT_FONT) return;
  loadFont(fontFace);
  const inherit = fontFace === 'inherit';
  root.style.setProperty('--media-font-family', inherit ? getComputedStyle(root).fontFamily : `"${fontFace.replace(/["\\]/g, '\\$&')}", ${FALLBACK}`);
}
