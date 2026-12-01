// The own captions button and menu (S-3): the built-in captions controls read `subtitlesShowing`, which treats the
// `hidden` tracks of the own renderer as off. The button has the Compat captions icons; the menu has "Off" and one
// item per track. It goes after the speed and chapters buttons, where v4 had its captions button.
import { registerIcons } from '@videojs/html/icons';
import { captionsOffIcon } from '../../icons/captions-off.js';
import { captionsOnIcon } from '../../icons/captions-on.js';
import { createRadioMenu, radioItem } from '../shared/radio-menu.js';

registerIcons('compat', { 'captions-off': captionsOffIcon, 'captions-on': captionsOnIcon });

const OFF = 'off';

const icons = `
<media-icon family="compat" name="captions-off" class="media-button-icon media-captions-button-off-icon">
</media-icon>
<media-icon family="compat" name="captions-on" class="media-button-icon media-captions-button-on-icon">
</media-icon>`;

/** A Video.js text, translated by the player locale. */
export function playerText(token: string, english: string): HTMLElement {
  const text = document.createElement('media-text');
  text.setAttribute('token', token);
  text.textContent = english;
  return text;
}

/** A track to list: its label (empty for none) and kind. */
export interface MenuTrack {
  readonly label: string;
  readonly kind: string;
}

/** As the Video.js captions menu: the label, else the kind; a CC or SUB badge tells apart tracks with one label. */
function trackItem({ label, kind }: MenuTrack, index: number, tracks: readonly MenuTrack[]): DocumentFragment {
  const text = label || (kind === 'captions' ? playerText('menu.captions', 'Captions') : playerText('menu.subtitles', 'Subtitles'));
  const shared = tracks.some((other, otherIndex) => otherIndex !== index && other.label === label);
  return radioItem(String(index), text, shared ? (kind === 'captions' ? 'CC' : 'SUB') : '');
}

export interface CaptionsMenu {
  /** Lists "Off" and the tracks; without tracks, the button is hidden. */
  setItems(tracks: readonly MenuTrack[]): void;
  /** Shows `index` (a track of the list) or `null` (off) as selected. */
  set(index: number | null): void;
  remove(): void;
}

/** Adds the button and the menu; picking an item calls `onSelect` with its index, or `null` for "Off". */
export function createMenu(player: HTMLElement, onSelect: (index: number | null) => void): CaptionsMenu {
  const menu = createRadioMenu(player, {
    name: 'media-captions',
    icons,
    token: 'menu.captions',
    text: 'Captions',
    onSelect: (value) => onSelect(value === OFF ? null : Number(value)),
  });
  const { button, group } = menu;
  // `c` is the feature's own key
  button.setAttribute('aria-keyshortcuts', 'c');
  group.value = OFF;

  return {
    setItems(tracks) {
      menu.setItems(tracks.length ? [radioItem(OFF, playerText('menu.off', 'Off')), ...tracks.map(trackItem)] : []);
    },
    set(index) {
      group.value = index === null ? OFF : String(index);
      button.toggleAttribute('data-active', index !== null);
    },
    remove: menu.remove,
  };
}
