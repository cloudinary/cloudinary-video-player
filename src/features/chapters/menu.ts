// The chapters button and menu (`chaptersButton`, as the v4 Video.js 8 chapters button): one item per chapter, the
// current one checked; picking one, also the current one, seeks to its start. The menu is the one of the Video.js
// 10.7.0 Compat skin template (Apache-2.0); the button has the v4 chapters icon. It goes after the speed button and
// before the captions button, as in v4. The skin CSS styles it.
import '@videojs/html/ui/menu';
import '@videojs/html/ui/menu-content';
import '@videojs/html/ui/menu-radio-group';
import '@videojs/html/ui/menu-radio-item';
import '@videojs/html/ui/menu-item-indicator';
import { registerIcons } from '@videojs/html/icons';
import { chaptersIcon } from '../../icons/chapters.js';
import { checkIcon } from '../../icons/check.js';

registerIcons('compat', { chapters: chaptersIcon, check: checkIcon });

// `type="button"`: never submits a form the integrator put the player in. Video.js has no "Chapters" text: the
// token keeps it in English until a locale has one.
const template = (id: string): string => `
<button type="button" commandfor="${id}-popup" class="media-button media-chapters-button" id="${id}-trigger">
<media-icon family="compat" name="chapters" class="media-button-icon">
</media-icon>
<media-text class="media-chapters-button-label" token="menu.chapters">Chapters</media-text>
</button>
<media-tooltip trigger="${id}-trigger" side="top" class="media-popup media-popup-safe-area media-popup-transition media-tooltip-popup">
<media-text token="menu.chapters">Chapters</media-text>
</media-tooltip>
<media-menu side="top" align="center" class="media-popup media-popup-safe-area media-menu-popup media-chapters-popup" id="${id}-popup">
<media-menu-content class="media-menu-content">
<media-menu-radio-group class="media-menu-radio-group" aria-label="Chapters">
</media-menu-radio-group>
</media-menu-content>
</media-menu>`;

const itemTemplate = `
<media-menu-radio-item class="media-menu-radio-item">
<span data-part="label">
</span>
<media-menu-item-indicator force-mount class="media-menu-indicator">
<media-icon family="compat" name="check" class="media-menu-radio-icon">
</media-icon>
</media-menu-item-indicator>
</media-menu-radio-item>`;

/** A chapter item: its index, and its title as text (the integrator's text, never markup). */
function item(title: string, index: number): DocumentFragment {
  const fragment = document.createRange().createContextualFragment(itemTemplate);
  fragment.querySelector('media-menu-radio-item')?.setAttribute('value', String(index));
  fragment.querySelector('[data-part="label"]')?.replaceChildren(title);
  return fragment;
}

export interface ChaptersMenu {
  /** Lists the chapter titles; the button shows once there are some. */
  setItems(titles: readonly string[]): void;
  /** Checks chapter `index`, or none. */
  set(index: number | null): void;
  remove(): void;
}

// `commandfor` and `trigger` find their element by document ID: unique per menu
let menus = 0;

/** Adds the button and the menu; picking a chapter calls `onSelect` with its index. */
export function createMenu(player: HTMLElement, onSelect: (index: number) => void): ChaptersMenu {
  const fragment = document.createRange().createContextualFragment(template(`cld-vp-chapters-${++menus}`));
  const button = fragment.querySelector('button') as HTMLButtonElement;
  const group = fragment.querySelector('media-menu-radio-group') as HTMLElement & { value: string };
  // `data-hidden` (Compat CSS), not `hidden`: the menu keeps the `hidden` its trigger had when it linked it
  button.toggleAttribute('data-hidden', true);
  // Also for the checked item: it seeks back to the start of the current chapter
  group.addEventListener('value-change', (event) => onSelect(Number((event as CustomEvent<{ value: string }>).detail.value)));

  const elements = [...fragment.children];
  const end = player.querySelector('.video-controls-row > .video-controls-group:last-child') as Element;
  // After the speed button and the source switcher, before the captions button, also when those load later (each
  // goes after the ones before it)
  const previous = [...end.querySelectorAll(':scope > :is(.media-menu-rate-popup, .cld-source-switcher-popup)')].at(-1);
  if (previous) previous.after(fragment);
  else end.prepend(fragment);

  return {
    setItems(titles) {
      group.replaceChildren(...titles.map(item));
      button.toggleAttribute('data-hidden', titles.length === 0);
    },
    set(index) {
      group.value = index === null ? '' : String(index);
    },
    remove() {
      for (const element of elements) element.remove();
    },
  };
}
