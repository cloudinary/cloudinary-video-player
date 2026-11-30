// The v4 skins and `colors` (T081, T082) on the real layer: `theme.css` maps the v4 colors onto the skin tokens.
import { afterEach, describe, expect, it } from 'vitest';
import { mountLayer, unmountLayers, type MountedLayer } from '../helpers/layer.ts';

afterEach(unmountLayers);

/** The color and background of the skin's bottom play button, and the color of the time slider fill. */
function colors({ root }: MountedLayer): { icon: string; fill: string } {
  const button = root.querySelector('.video-controls-start .media-play-button') as HTMLElement;
  const fill = root.querySelector('.media-time-slider-fill') ?? root.querySelector('media-time-slider');
  return { icon: getComputedStyle(button).color, fill: getComputedStyle(fill as Element).getPropertyValue('--media-primary').trim() };
}

describe('skin colors', () => {
  it('uses the v4 dark colors by default: white icons, the #0D9AFF accent', () => {
    expect(colors(mountLayer())).toEqual({ icon: 'rgb(255, 255, 255)', fill: '#0D9AFF' });
  });

  it('uses black icons in the light skin', () => {
    expect(colors(mountLayer({ skin: 'light' }))).toEqual({ icon: 'rgb(0, 0, 0)', fill: '#0D9AFF' });
  });

  it('takes the given colors and keeps the skin color for the others', () => {
    const mounted = mountLayer({ skin: 'light', colors: { accent: '#ff0000' } });
    expect(colors(mounted)).toEqual({ icon: 'rgb(0, 0, 0)', fill: '#ff0000' });
    expect(getComputedStyle(mounted.root).getPropertyValue('--color-base').trim()).toBe('#FFFFFF');
  });

  it('keeps the skin colors when the player has no source', () => {
    const { root } = mountLayer({ skin: 'light' });
    expect(root.classList).toContain('cld-video-player-skin-light');
    expect(root.querySelector('.media-skin')?.getAttribute('data-theme')).toBe('compat');
  });
});
