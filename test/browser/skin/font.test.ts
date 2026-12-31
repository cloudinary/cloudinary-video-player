// The default font and `fontFace` (T083, FR-041) on the real layer: Inter ships with the player (`font.css`).
import { afterEach, describe, expect, it } from 'vitest';
import { mountLayer, unmountLayers } from '../helpers/layer.ts';

const GOOGLE_FONTS = 'link[href^="https://fonts.googleapis.com/"]';

afterEach(() => {
  unmountLayers();
  for (const link of document.querySelectorAll(GOOGLE_FONTS)) link.remove();
  document.body.style.fontFamily = '';
});

// Without the quotes: Chromium keeps them, Firefox does not
const fontOf = (root: HTMLElement): string =>
  getComputedStyle(root.querySelector('.media-container') as Element).fontFamily.replaceAll('"', '');

describe('font', () => {
  it('uses the shipped Inter by default, with no request to another host (SC-013)', async () => {
    const { root } = mountLayer();

    expect(fontOf(root)).toMatch(/^Inter Variable, Inter,/);
    const faces = await document.fonts.load('400 13px "Inter Variable"', 'Play');
    // Only an @font-face rule makes a FontFace: `loaded` means the shipped woff2 loaded
    expect(faces.map(({ family, status }) => [family.replaceAll('"', ''), status])).toEqual([['Inter Variable', 'loaded']]);
    expect(document.querySelector(GOOGLE_FONTS)).toBeNull();
  });

  it('loads another font from Google Fonts, as v4, in place of Inter', () => {
    const { root } = mountLayer({ fontFace: 'Fira Sans' });

    expect([...document.querySelectorAll(GOOGLE_FONTS)].map((link) => link.getAttribute('href'))).toEqual([
      'https://fonts.googleapis.com/css2?family=Fira+Sans&display=swap',
    ]);
    expect(fontOf(root)).toBe('Fira Sans, ui-sans-serif, system-ui, sans-serif');
  });

  it('takes the font of the page with `inherit` (v4)', () => {
    document.body.style.fontFamily = 'Georgia, serif';
    const { root } = mountLayer({ fontFace: 'inherit' });

    expect(fontOf(root)).toBe('Georgia, serif');
    expect(document.querySelector(GOOGLE_FONTS)).toBeNull();
  });
});
