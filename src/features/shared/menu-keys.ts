// Video.js (10.7.0 to 10.10.0) marks the current item of a menu one animation frame after the menu opens. A key before
// that frame started from the top of the list: with the speed at 1x, a fast Space, ArrowDown, Enter set the first rate.
import type { MenuElement } from '@videojs/html';

export type { MenuElement };

/** Marks the current item of `menu` before it handles a key that `trigger` gets while the menu is open. */
export function markCurrentItemOnKey(trigger: Element, menu: MenuElement): void {
  // Capture: before the menu's own listener on the trigger
  trigger.addEventListener('keydown', () => {
    if (menu.open && !menu.querySelector('[data-highlighted]')) menu.menu?.highlightInitialItem({ preventScroll: true });
  }, { capture: true });
}
