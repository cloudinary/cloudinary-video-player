import { vi } from 'vitest';
import videojs from 'video.js';
import { isSafeUrl } from '../../src/utils/url';
import LogoButton from '../../src/components/logoButton/logo-button';
import ShoppablePanel from '../../src/components/shoppable-bar/panel/shoppable-panel';
import ShoppableProductsOverlay from '../../src/components/shoppable-bar/layout/shoppable-products-overlay';
import ContextMenu from '../../src/plugins/context-menu/components/context-menu';

const UNSAFE = 'javascript:alert(1)';
const SAFE = 'https://example.com/product';

describe('isSafeUrl', () => {
  it.each([
    'http://example.com',
    'https://example.com/path?q=1#h',
    'HTTPS://EXAMPLE.COM',
    '/relative/path',
    'relative/path',
    '//example.com/path'
  ])('accepts %s', (url) => {
    expect(isSafeUrl(url)).toBe(true);
  });

  it.each([
    'javascript:alert(1)',
    'JaVaScRiPt:alert(1)',
    ' javascript:alert(1)',
    '\njavascript:alert(1)',
    '\x01javascript:alert(1)',
    'java\tscript:alert(1)',
    'data:text/html,<script>alert(1)</script>',
    'vbscript:msgbox(1)',
    'blob:https://example.com/id',
    'file:///etc/passwd',
    'mailto:a@example.com',
    'http://[invalid'
  ])('rejects %j', (url) => {
    expect(isSafeUrl(url)).toBe(false);
  });

  it.each([undefined, null, 1, {}])('rejects non-string %j', (url) => {
    expect(isSafeUrl(url)).toBe(false);
  });
});

describe('URL sinks', () => {
  let player;

  beforeEach(() => {
    const el = document.createElement('video');
    document.body.appendChild(el);
    player = videojs(el);
  });

  afterEach(() => {
    player.dispose();
    vi.restoreAllMocks();
  });

  describe('logo button', () => {
    const logoHref = (logoOnclickUrl) =>
      new LogoButton(player, { playerOptions: { showLogo: true, logoOnclickUrl } }).el().getAttribute('href');

    it('links a safe URL', () => {
      expect(logoHref(SAFE)).toBe(SAFE);
    });

    it('does not link an unsafe URL', () => {
      expect(logoHref(UNSAFE)).toBeNull();
    });
  });

  describe('shoppable hotspot', () => {
    const hotspotHref = (clickUrl) => {
      const overlay = new ShoppableProductsOverlay(player, {
        products: [{ productName: 'p', hotspots: [{ time: '0', clickUrl, x: '1%', y: '1%', tooltipPosition: 'top' }] }]
      });
      overlay.renderProducts();
      return overlay.el().querySelector('a').getAttribute('href');
    };

    it('links a safe URL', () => {
      expect(hotspotHref(SAFE)).toBe(SAFE);
    });

    it('does not link an unsafe URL', () => {
      expect(hotspotHref(UNSAFE)).toBeNull();
    });
  });

  describe('shoppable panel go-to', () => {
    const clickProduct = (url) => {
      const open = vi.spyOn(window, 'open').mockImplementation(() => null);
      player.cloudinary = { cloudinaryConfig: () => ({ cloud_name: 'demo' }) };
      const panel = new ShoppablePanel(player, {
        products: [{ productId: '1', productName: 'p', publicId: 'sample', onClick: { action: 'goto', args: { url } } }]
      });
      panel.el().querySelector('a').click();
      return open;
    };

    it('opens a safe URL', () => {
      expect(clickProduct(SAFE)).toHaveBeenCalledWith(SAFE, '_blank');
    });

    it('does not open an unsafe URL', () => {
      expect(clickProduct(UNSAFE)).not.toHaveBeenCalled();
    });
  });

  describe('context menu', () => {
    const clickItem = (href) => {
      const open = vi.spyOn(window, 'open').mockImplementation(() => null);
      const menu = new ContextMenu(player, { content: [{ label: 'item', href }] });
      menu.children()[0].handleClick();
      return open;
    };

    it('opens a safe URL', () => {
      expect(clickItem(SAFE)).toHaveBeenCalledWith(SAFE);
    });

    it('does not open an unsafe URL', () => {
      expect(clickItem(UNSAFE)).not.toHaveBeenCalled();
    });
  });
});
