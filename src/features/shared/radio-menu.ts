// A menu button of the control bar with a list to pick one item from (the source switcher, chapters and captions
// menus). The menu is the one of the Video.js 10.7.0 Compat skin template (Apache-2.0); the skin CSS styles it. The
// button, its tooltip and the list have one name: a Video.js text, which a locale translates.
import '@videojs/html/ui/menu';
import '@videojs/html/ui/menu-content';
import '@videojs/html/ui/menu-radio-group';
import '@videojs/html/ui/menu-radio-item';
import '@videojs/html/ui/menu-item-indicator';
import { registerIcons } from '@videojs/html/icons';
import { checkIcon } from '../../icons/check.js';
import { markCurrentItemOnKey, type MenuElement } from './menu-keys.js';
import { HIDDEN_LABEL } from './text.js';

registerIcons('compat', { check: checkIcon });

// The order of the menus in the control bar, as v4: each goes after the ones before it, also when those load later
const ORDER = ['media-menu-rate', 'cld-source-switcher', 'media-chapters', 'media-captions'];

export interface RadioMenuSpec {
  /** The class prefix (one of `ORDER`): `-button` and `-popup` follow it. */
  readonly name: string;
  /** The icons of the button, as markup. */
  readonly icons: string;
  /** The Video.js text token of the name, and its English text. */
  readonly token: string;
  readonly text: string;
  /** Called with the value of the picked item, also when it is the checked one. */
  readonly onSelect: (value: string) => void;
}

export interface RadioMenu {
  readonly button: HTMLButtonElement;
  /** Its `value` checks the item with that value; an unknown one checks none. */
  readonly group: HTMLElement & { value: string };
  /** Lists `items` (see `radioItem`), with the same one checked; without items, the button is hidden. */
  setItems(items: readonly DocumentFragment[]): void;
  /** Whether the focus is on the button or in the menu. */
  hasFocus(): boolean;
  remove(): void;
}

// `type="button"`: never submits a form the integrator put the player in. The list takes its name from the hidden
// label of the button.
const template = ({ name, icons, token, text }: RadioMenuSpec, id: string): string => `
<button type="button" commandfor="${id}-popup" class="media-button ${name}-button" id="${id}-trigger">
${icons}
<media-text class="${HIDDEN_LABEL}" id="${id}-label" token="${token}">${text}</media-text>
</button>
<media-tooltip trigger="${id}-trigger" side="top" class="media-popup media-popup-safe-area media-popup-transition media-tooltip-popup">
<media-text token="${token}">${text}</media-text>
</media-tooltip>
<media-menu side="top" align="center" class="media-popup media-popup-safe-area media-menu-popup ${name}-popup" id="${id}-popup">
<media-menu-content class="media-menu-content">
<media-menu-radio-group class="media-menu-radio-group" aria-labelledby="${id}-label">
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

/** An item: `value`, its label as text or a node (an integrator's label is text, never markup), and a badge. */
export function radioItem(value: string, label: Node | string, badge = ''): DocumentFragment {
  const fragment = document.createRange().createContextualFragment(itemTemplate);
  fragment.querySelector('media-menu-radio-item')?.setAttribute('value', value);
  fragment.querySelector('[data-part="label"]')?.replaceChildren(label);
  const badgePart = fragment.querySelector('[data-part="badge"]') as HTMLElement;
  badgePart.textContent = badge;
  badgePart.hidden = !badge;
  return fragment;
}

// `commandfor`, `trigger` and `aria-labelledby` find their element by document ID: unique per menu
let menus = 0;

/** Adds the hidden button and its menu to the control bar of `player`. */
export function createRadioMenu(player: HTMLElement, spec: RadioMenuSpec): RadioMenu {
  const fragment = document.createRange().createContextualFragment(template(spec, `cld-vp-menu-${++menus}`));
  const button = fragment.querySelector('button') as HTMLButtonElement;
  const group = fragment.querySelector('media-menu-radio-group') as RadioMenu['group'];
  // `data-hidden` (Compat CSS), not `hidden`: the menu keeps the `hidden` its trigger had when it linked it
  button.toggleAttribute('data-hidden', true);
  group.addEventListener('value-change', (event) => spec.onSelect((event as CustomEvent<{ value: string }>).detail.value));

  markCurrentItemOnKey(button, fragment.querySelector('media-menu') as MenuElement);

  const elements = [...fragment.children];
  const end = player.querySelector('.video-controls-row > .video-controls-group:last-child') as Element;
  const before = ORDER.slice(0, ORDER.indexOf(spec.name)).map((name) => `.${name}-popup`);
  const previous = [...end.querySelectorAll(`:scope > :is(${before.join(', ')})`)].at(-1);
  if (previous) previous.after(fragment);
  else end.prepend(fragment);

  return {
    button,
    group,
    setItems(items) {
      const { value } = group;
      group.replaceChildren(...items);
      group.value = value;
      button.toggleAttribute('data-hidden', items.length === 0);
    },
    hasFocus: () => elements.some((element) => element.contains(document.activeElement)),
    remove() {
      for (const element of elements) element.remove();
    },
  };
}
