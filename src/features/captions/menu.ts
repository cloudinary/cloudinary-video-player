// The own captions button and menu (S-3): the built-in captions controls read `subtitlesShowing`, which treats the
// `hidden` tracks of the own renderer as off. The button has the Compat captions icons; the menu is the one of the
// Video.js 10.7.0 Compat skin template (Apache-2.0), with "Off" and one item per track. It goes after the speed
// and chapters buttons, where v4 had its captions button. The skin CSS styles it.
import '@videojs/html/ui/menu';
import '@videojs/html/ui/menu-content';
import '@videojs/html/ui/menu-radio-group';
import '@videojs/html/ui/menu-radio-item';
import '@videojs/html/ui/menu-item-indicator';
import { registerIcons } from '@videojs/html/icons';
import { captionsOffIcon } from '../../icons/captions-off.js';
import { captionsOnIcon } from '../../icons/captions-on.js';
import { checkIcon } from '../../icons/check.js';

registerIcons('compat', { 'captions-off': captionsOffIcon, 'captions-on': captionsOnIcon, check: checkIcon });

const OFF = 'off';

// `type="button"`: never submits a form the integrator put the player in. `c` is the feature's own key.
const template = (id: string): string => `
<button type="button" commandfor="${id}-popup" class="media-button media-captions-button" id="${id}-trigger" aria-keyshortcuts="c">
<media-icon family="compat" name="captions-off" class="media-button-icon media-captions-button-off-icon">
</media-icon>
<media-icon family="compat" name="captions-on" class="media-button-icon media-captions-button-on-icon">
</media-icon>
<media-text class="media-captions-button-label" token="menu.captions">Captions</media-text>
</button>
<media-tooltip trigger="${id}-trigger" side="top" class="media-popup media-popup-safe-area media-popup-transition media-tooltip-popup">
<media-text token="menu.captions">Captions</media-text>
</media-tooltip>
<media-menu side="top" align="center" class="media-popup media-popup-safe-area media-menu-popup" id="${id}-popup">
<media-menu-content class="media-menu-content">
<media-menu-radio-group class="media-menu-radio-group" value="${OFF}" aria-label="Captions">
</media-menu-radio-group>
</media-menu-content>
</media-menu>`;

const itemTemplate = `
<media-menu-radio-item class="media-menu-radio-item">
<span data-part="label">
</span>
<span data-part="badge" class="media-menu-badge" hidden>
</span>
<media-menu-item-indicator force-mount class="media-menu-indicator">
<media-icon family="compat" name="check" class="media-menu-radio-icon">
</media-icon>
</media-menu-item-indicator>
</media-menu-radio-item>`;

/** A menu item: `value`, and its label as text (a track label is the integrator's text, never markup). */
function item(value: string, label: Node | string, badge = ''): DocumentFragment {
  const fragment = document.createRange().createContextualFragment(itemTemplate);
  fragment.querySelector('media-menu-radio-item')?.setAttribute('value', value);
  fragment.querySelector('[data-part="label"]')?.replaceChildren(label);
  const badgePart = fragment.querySelector('[data-part="badge"]') as HTMLElement;
  badgePart.textContent = badge;
  badgePart.hidden = !badge;
  return fragment;
}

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
  return item(String(index), text, shared ? (kind === 'captions' ? 'CC' : 'SUB') : '');
}

export interface CaptionsMenu {
  /** Lists "Off" and the tracks; without tracks, the button is hidden. */
  setItems(tracks: readonly MenuTrack[]): void;
  /** Shows `index` (a track of the list) or `null` (off) as selected. */
  set(index: number | null): void;
  remove(): void;
}

// `commandfor` and `trigger` find their element by document ID: unique per menu
let menus = 0;

/** Adds the button and the menu; picking an item calls `onSelect` with its index, or `null` for "Off". */
export function createMenu(player: HTMLElement, onSelect: (index: number | null) => void): CaptionsMenu {
  const fragment = document.createRange().createContextualFragment(template(`cld-vp-captions-${++menus}`));
  const button = fragment.querySelector('button') as HTMLButtonElement;
  const group = fragment.querySelector('media-menu-radio-group') as HTMLElement & { value: string };
  // `data-hidden` (Compat CSS), not `hidden`: the menu keeps the `hidden` its trigger had when it linked it
  button.toggleAttribute('data-hidden', true);
  group.addEventListener('value-change', (event) => {
    const { value } = (event as CustomEvent<{ value: string }>).detail;
    onSelect(value === OFF ? null : Number(value));
  });

  const elements = [...fragment.children];
  const end = player.querySelector('.video-controls-row > .video-controls-group:last-child') as Element;
  // After the speed, source switcher and chapters buttons, also when those load later (each goes after the ones before it)
  const previous = [...end.querySelectorAll(':scope > :is(.media-menu-rate-popup, .cld-source-switcher-popup, .media-chapters-popup)')].at(-1);
  if (previous) previous.after(fragment);
  else end.prepend(fragment);

  return {
    setItems(tracks) {
      const { value } = group;
      group.replaceChildren(item(OFF, playerText('menu.off', 'Off')), ...tracks.map(trackItem));
      group.value = value;
      button.toggleAttribute('data-hidden', tracks.length === 0);
    },
    set(index) {
      group.value = index === null ? OFF : String(index);
      button.toggleAttribute('data-active', index !== null);
    },
    remove() {
      for (const element of elements) element.remove();
    },
  };
}
