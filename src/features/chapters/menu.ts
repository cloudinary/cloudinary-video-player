// The chapters button and menu (`chaptersButton`, as the v4 Video.js 8 chapters button): one item per chapter, the
// current one checked; picking one, also the current one, seeks to its start. The button has the v4 chapters icon. It
// goes after the speed button and before the captions button, as in v4.
import { registerIcons } from '@videojs/html/icons';
import { chaptersIcon } from '../../icons/chapters.js';
import { createRadioMenu, radioItem } from '../shared/radio-menu.js';

registerIcons('compat', { chapters: chaptersIcon });

export interface ChaptersMenu {
  /** Lists the chapter titles (the integrator's text, never markup); the button shows once there are some. */
  setItems(titles: readonly string[]): void;
  /** Checks chapter `index`, or none. */
  set(index: number | null): void;
  remove(): void;
}

/** Adds the button and the menu; picking a chapter calls `onSelect` with its index. */
export function createMenu(player: HTMLElement, onSelect: (index: number) => void): ChaptersMenu {
  // Video.js has no "Chapters" text: the token keeps it in English until a locale has one
  const menu = createRadioMenu(player, {
    name: 'media-chapters',
    icons: '<media-icon family="compat" name="chapters" class="media-button-icon"></media-icon>',
    token: 'menu.chapters',
    text: 'Chapters',
    onSelect: (value) => onSelect(Number(value)),
  });
  return {
    setItems: (titles) => menu.setItems(titles.map((title, index) => radioItem(String(index), title))),
    set(index) {
      menu.group.value = index === null ? '' : String(index);
    },
    remove: menu.remove,
  };
}
