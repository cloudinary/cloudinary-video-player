// The v4 skins, their run-time switch and `colors` (T081, T082) on the real layer: `theme.css` maps the v4 colors
// onto the skin tokens.
import { afterEach, describe, expect, it } from 'vitest';
import { setSkin } from '../../../src/shell/layout.ts';
import { mountLayer, unmountLayers, type MountedLayer } from '../helpers/layer.ts';

afterEach(unmountLayers);

const style = (root: HTMLElement, selector: string): CSSStyleDeclaration => getComputedStyle(root.querySelector(selector) as Element);

/** The color of the skin's bottom play button, and the color of the time slider fill. */
function colors({ root }: MountedLayer): { icon: string; fill: string } {
  return { icon: style(root, '.video-controls-start .media-play-button').color, fill: style(root, '.media-time-slider-fill').backgroundColor };
}

describe('skin colors', () => {
  it('uses the v4 dark colors by default: white icons, the #0D9AFF accent', () => {
    expect(colors(mountLayer())).toEqual({ icon: 'rgb(255, 255, 255)', fill: 'rgb(13, 154, 255)' });
  });

  it('uses black icons in the light skin', () => {
    expect(colors(mountLayer({ skin: 'light' }))).toEqual({ icon: 'rgb(0, 0, 0)', fill: 'rgb(13, 154, 255)' });
  });

  it('switches the colors when the skin changes at run time', () => {
    const mounted = mountLayer();
    setSkin(mounted.root, 'light');

    expect(colors(mounted)).toEqual({ icon: 'rgb(0, 0, 0)', fill: 'rgb(13, 154, 255)' });
  });

  it('takes the given colors and keeps the skin color for the others', () => {
    const mounted = mountLayer({ skin: 'light', colors: { accent: '#ff0000' } });
    expect(colors(mounted)).toEqual({ icon: 'rgb(0, 0, 0)', fill: 'rgb(255, 0, 0)' });
    expect(getComputedStyle(mounted.root).getPropertyValue('--color-base').trim()).toBe('#FFFFFF');
  });

  it.each([
    ['dark', 'color(srgb 0 0 0 / 0.6)'],
    ['light', 'color(srgb 1 1 1 / 0.8)'],
  ] as const)('gives the control bar and the center buttons the v4 surface in the %s skin', (skin, surface) => {
    const { root } = mountLayer({ skin });
    expect(style(root, '.video-controls-bottom').backgroundColor).toBe(surface);
    expect(style(root, '.video-controls-center-play').backgroundColor).toBe(surface);
  });

  it('keeps the skin colors when the player has no source', () => {
    const { root } = mountLayer({ skin: 'light' });
    expect(root.classList).toContain('cld-video-player-skin-light');
    expect(root.querySelector('.media-skin')?.getAttribute('data-theme')).toBe('compat');
  });
});
