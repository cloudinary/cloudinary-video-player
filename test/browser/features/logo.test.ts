// The logo link (T087) on the real layer: last in the control bar, only http and https URLs.
import { afterEach, describe, expect, it } from 'vitest';
import { DEMO, LIVE, type MountedLayer, mountLayer, nameOf, unmountLayers } from '../helpers/layer.ts';

afterEach(unmountLayers);

const logo = ({ root }: MountedLayer): HTMLAnchorElement | null => root.querySelector('a.cld-logo');

/** A layer with the controls, loading the MP4 of `sea_turtle`. */
function load(options = {}): MountedLayer {
  const mounted = mountLayer({ controls: true, ...options });
  mounted.layer.source(DEMO.seaTurtle, { sourceTypes: ['mp4'] });
  return mounted;
}

describe('logo', () => {
  it('links to Cloudinary in a new tab by default, last in the control bar, with the icon in the text color (v4)', async () => {
    const mounted = load({ playbackRates: [1, 2] });
    await expect.poll(() => logo(mounted), LIVE).not.toBeNull();
    const link = logo(mounted) as HTMLAnchorElement;
    expect(link.href).toBe('https://cloudinary.com/');
    expect(link.target).toBe('_blank');
    expect(nameOf(link)).toBe('cloudinary.com, opens in a new tab');
    // After the speed button, which loads in its own chunk
    await expect.poll(() => link.parentElement?.querySelector('media-playback-rate-button'), LIVE).not.toBeNull();
    expect(link.parentElement?.lastElementChild).toBe(link);
    expect(getComputedStyle(link.querySelector('svg') as Element).fill).toBe('rgb(255, 255, 255)');
  });

  it('[qa:VIDEO-21423/docs-ui-config risk:low] keeps the skin text color under a page `a { color }` rule', async () => {
    const style = document.head.appendChild(Object.assign(document.createElement('style'), { textContent: 'a, a:hover { color: red; }' }));
    try {
      const mounted = load();
      await expect.poll(() => logo(mounted), LIVE).not.toBeNull();
      expect(getComputedStyle((logo(mounted) as HTMLAnchorElement).querySelector('svg') as Element).fill).toBe('rgb(255, 255, 255)');
    } finally {
      style.remove();
    }
  });

  it('takes the given image and page', async () => {
    const mounted = load({ logoImageUrl: 'https://example.com/logo.png', logoOnclickUrl: 'https://example.com/' });
    await expect.poll(() => logo(mounted), LIVE).not.toBeNull();
    expect(logo(mounted)?.href).toBe('https://example.com/');
    expect(logo(mounted)?.querySelector('img')?.src).toBe('https://example.com/logo.png');
    expect(nameOf(logo(mounted))).toBe('example.com, opens in a new tab');
  });

  it('never uses a URL that is not http or https', async () => {
    const mounted = load({ logoImageUrl: 'javascript:alert(1)', logoOnclickUrl: 'javascript:alert(1)' });
    await expect.poll(() => logo(mounted), LIVE).not.toBeNull();
    expect(logo(mounted)?.href).toBe('https://cloudinary.com/');
    expect(logo(mounted)?.querySelector('img')).toBeNull();
  });

  it('has no logo with `showLogo: false`', async () => {
    const mounted = load({ showLogo: false, title: 'Turtle' });
    // The title bar loads in the same way, so the features have set up
    await expect.poll(() => mounted.root.querySelector('.cld-title-bar'), LIVE).not.toBeNull();
    expect(logo(mounted)).toBeNull();
  });
});
