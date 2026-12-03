// The context menu (T090) on the real layer: the v4 items on a right click, used with the keyboard.
import { afterEach, describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import { VERSION } from '../../../src/core/version.ts';
import { DEMO, LIVE, type MountedLayer, mountLayer, unmountLayers } from '../helpers/layer.ts';

afterEach(unmountLayers);

const menu = ({ root }: MountedLayer): HTMLElement | null => root.querySelector('[role="menu"]');
const labels = (mounted: MountedLayer): string[] => [...(menu(mounted)?.querySelectorAll('[role="menuitem"]') ?? [])].map((item) => item.textContent ?? '');

/** A layer with the controls, loading the MP4 of `sea_turtle`, with the features set up. */
async function load(options = {}): Promise<MountedLayer> {
  const mounted = mountLayer({ controls: true, title: 'Turtle', ...options });
  // Room for the menu: without the shell CSS, the test player is as tall as an empty video (150 px)
  mounted.root.style.height = '360px';
  mounted.layer.source(DEMO.seaTurtle, { sourceTypes: ['mp4'] });
  // The title bar loads in the same way as the menu
  await expect.poll(() => mounted.root.querySelector('.cld-title-bar'), LIVE).not.toBeNull();
  return mounted;
}

/** A right click at `x`, `y` in the player; `false` when the player took it. */
function rightClick({ root }: MountedLayer, x = 100, y = 20): boolean {
  const bounds = root.getBoundingClientRect();
  const init = { bubbles: true, cancelable: true, clientX: bounds.left + x, clientY: bounds.top + y };
  return root.querySelector('video')?.dispatchEvent(new MouseEvent('contextmenu', init)) ?? true;
}

/** Where the menu is in the player: left, top, right and bottom. */
function placeOf(mounted: MountedLayer): number[] {
  const container = mounted.root.querySelector('media-container')?.getBoundingClientRect() as DOMRect;
  const place = menu(mounted)?.getBoundingClientRect() as DOMRect;
  return [place.left - container.left, place.top - container.top, container.right - place.right, container.bottom - place.bottom];
}

describe('context menu', () => {
  it('opens the v4 menu at the pointer instead of the browser menu', async () => {
    const mounted = await load();
    await expect.poll(() => rightClick(mounted), LIVE).toBe(false);
    // The test layer is muted
    expect(labels(mounted)).toEqual(['Loop', 'Play', 'Unmute', 'Fullscreen', `Cloudinary Player v${VERSION}`]);
    expect(menu(mounted)?.getAttribute('aria-label')).toBe('Player menu');
    expect(placeOf(mounted).slice(0, 2)).toEqual([100, 20]);
    // Inside the player at its corner
    const { width, height } = mounted.root.getBoundingClientRect();
    rightClick(mounted, width - 1, height - 1);
    expect(placeOf(mounted).every((gap) => gap >= 0)).toBe(true);
  });

  it('is used with the keyboard, and gives the focus back', async () => {
    const mounted = await load();
    const before = mounted.root.querySelector('media-play-button') as HTMLElement;
    before.focus();
    await expect.poll(() => rightClick(mounted), LIVE).toBe(false);
    expect(document.activeElement?.textContent).toBe('Loop');
    await userEvent.keyboard('{ArrowUp}');
    expect(document.activeElement?.textContent).toBe(`Cloudinary Player v${VERSION}`);
    await userEvent.keyboard('{Home}');
    await userEvent.keyboard('{Enter}');
    expect(mounted.media.loop).toBe(true);
    expect(menu(mounted)).toBeNull();
    expect(document.activeElement).toBe(before);
    rightClick(mounted);
    expect(labels(mounted)[0]).toBe('Unloop');
    await userEvent.keyboard('{Escape}');
    expect(menu(mounted)).toBeNull();
    expect(document.activeElement).toBe(before);
  });

  it('closes on a press outside', async () => {
    const mounted = await load();
    await expect.poll(() => rightClick(mounted), LIVE).toBe(false);
    document.body.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
    expect(menu(mounted)).toBeNull();
  });

  it('shows only the version when the controls are off (v4)', async () => {
    const mounted = await load();
    mounted.layer.setControls(false);
    await expect.poll(() => rightClick(mounted), LIVE).toBe(false);
    expect(labels(mounted)).toEqual([`Cloudinary Player v${VERSION}`]);
  });

  it('keeps the browser menu with `hideContextMenu`', async () => {
    const mounted = await load({ hideContextMenu: true });
    expect(rightClick(mounted)).toBe(true);
    expect(menu(mounted)).toBeNull();
  });
});
