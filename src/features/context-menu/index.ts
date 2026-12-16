// The v4 context menu (T090): a right click on the player (or a long press, where the browser sends `contextmenu`)
// opens it instead of the browser menu; `hideContextMenu: true` keeps the browser menu. The v4 items, built when the
// menu opens; with the controls off, only the version. It uses the skin's menu classes; the skin CSS places it. The
// labels are Video.js texts (the Video.js ones where it has them; English until a locale has the others); the
// version is not translated.
import { VERSION } from '../../core/version.js';
import type { FeatureContext, Teardown } from '../../player/context.js';
import { playerText } from '../shared/text.js';

interface Item {
  readonly label: string | Node;
  readonly action?: () => unknown;
}

const ignore = (): void => {};

function items({ media, player }: FeatureContext): Item[] {
  const version = { label: `Cloudinary Player v${VERSION}` };
  // `setControls` hides the controls with an inline style (create.ts)
  if ((player.querySelector('media-controls') as HTMLElement).style.display === 'none') return [version];
  const { isFullscreen } = player.store;
  return [
    { label: media.loop ? playerText('loop.disable', 'Unloop') : playerText('loop.enable', 'Loop'), action: () => (media.loop = !media.loop) },
    {
      label: media.paused ? playerText('buttons.play', 'Play') : playerText('buttons.pause', 'Pause'),
      action: () => (media.paused ? media.play().catch(ignore) : media.pause()),
    },
    { label: media.muted ? playerText('buttons.unmute', 'Unmute') : playerText('buttons.mute', 'Mute'), action: () => (media.muted = !media.muted) },
    {
      label: isFullscreen ? playerText('fullscreen.exit', 'Exit Fullscreen') : playerText('fullscreen.enter', 'Fullscreen'),
      action: () => (isFullscreen ? player.store.exitFullscreen() : player.store.requestFullscreen()).catch(ignore),
    },
    version,
  ];
}

function menuItem({ label, action }: Item, close: (refocus: boolean) => void): HTMLButtonElement {
  const item = Object.assign(document.createElement('button'), { type: 'button', className: 'media-menu-item', tabIndex: -1 });
  item.append(label);
  item.setAttribute('role', 'menuitem');
  if (!action) item.setAttribute('aria-disabled', 'true');
  else
    item.addEventListener('click', () => {
      action();
      close(true);
    });
  return item;
}

// Arrow keys move through the items (wrapping), Home and End go to the ends (WAI-ARIA menu pattern)
const MOVES: Readonly<Record<string, (index: number, count: number) => number>> = {
  ArrowDown: (index, count) => (index + 1) % count,
  ArrowUp: (index, count) => (index - 1 + count) % count,
  Home: () => 0,
  End: (_, count) => count - 1,
};

// `aria-labelledby` finds the name by document ID: unique per menu
let menus = 0;

export function setup(context: FeatureContext): Teardown {
  const { root, player, signal } = context;
  const container = player.querySelector('media-container') as HTMLElement;
  let menu: HTMLElement | null = null;
  let returnFocus: HTMLElement | null = null;

  const close = (refocus: boolean): void => {
    menu?.remove();
    menu = null;
    if (refocus) returnFocus?.focus();
  };

  const onKey = (event: KeyboardEvent): void => {
    const buttons = [...(menu?.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? [])];
    const move = MOVES[event.key];
    if (move) {
      event.preventDefault();
      buttons[move(buttons.indexOf(document.activeElement as HTMLElement), buttons.length)]?.focus();
    } else if (event.key === 'Escape') {
      event.preventDefault();
      close(true);
    } else if (event.key === 'Tab') close(false);
  };

  const open = (event: MouseEvent): void => {
    event.preventDefault();
    close(false);
    returnFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const next = Object.assign(document.createElement('div'), { className: 'media-menu-popup cld-context-menu' });
    next.setAttribute('role', 'menu');
    // Its name: a hidden text, which a locale translates
    const name = Object.assign(playerText('menu.player', 'Player menu'), { id: `cld-vp-context-menu-${++menus}`, hidden: true });
    next.setAttribute('aria-labelledby', name.id);
    next.append(name, ...items(context).map((item) => menuItem(item, close)));
    next.addEventListener('keydown', onKey);
    container.append(next);
    menu = next;
    // At the pointer, inside the player
    const bounds = container.getBoundingClientRect();
    const place = (at: number, start: number, room: number, size: number): string => `${Math.max(0, Math.min(at - start, room - size))}px`;
    next.style.left = place(event.clientX, bounds.left, bounds.width, next.offsetWidth);
    next.style.top = place(event.clientY, bounds.top, bounds.height, next.offsetHeight);
    (next.querySelector('[role="menuitem"]') as HTMLElement).focus();
  };

  root.addEventListener('contextmenu', open, { signal });
  // A press outside closes it; a right press also opens it again at the new place
  document.addEventListener('pointerdown', (event) => {
    if (menu && !menu.contains(event.target as Node)) close(false);
  }, { signal, capture: true });
  return () => close(false);
}
