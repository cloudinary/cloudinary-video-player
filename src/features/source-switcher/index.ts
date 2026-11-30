// The source switcher (T107, v4 `sourceSwitcherButton`): with `videoSources`, a menu button in the control bar lists
// the sources (their `label`, else their public ID) with the current one checked. Picking another one loads it with
// its own options and the same list, as v4 `source()`. The menu is the one of the Video.js 10.7.0 Compat skin
// template (Apache-2.0), as the chapters menu; the button has the v4 icon. It goes after the speed button and before
// the chapters button, as in v4. The skin CSS styles it.
import '@videojs/html/ui/menu';
import '@videojs/html/ui/menu-content';
import '@videojs/html/ui/menu-radio-group';
import '@videojs/html/ui/menu-radio-item';
import '@videojs/html/ui/menu-item-indicator';
import { registerIcons } from '@videojs/html/icons';
import { itemSource } from '../../core/source/video-sources.js';
import { checkIcon } from '../../icons/check.js';
import { sourceSwitcherIcon } from '../../icons/source-switcher.js';
import type { FeatureContext, Teardown } from '../../player/context.js';

registerIcons('compat', { 'source-switcher': sourceSwitcherIcon, check: checkIcon });

// Video.js has no text for it: English until a locale has one (v4 said "Sources")
const LABEL = 'Sources';

// `type="button"`: never submits a form the integrator put the player in
const template = (id: string): string => `
<button type="button" commandfor="${id}-popup" class="media-button cld-source-switcher-button" id="${id}-trigger" aria-label="${LABEL}">
<media-icon family="compat" name="source-switcher" class="media-button-icon">
</media-icon>
</button>
<media-tooltip trigger="${id}-trigger" side="top" class="media-popup media-popup-safe-area media-popup-transition media-tooltip-popup">${LABEL}</media-tooltip>
<media-menu side="top" align="center" class="media-popup media-popup-safe-area media-menu-popup cld-source-switcher-popup" id="${id}-popup">
<media-menu-content class="media-menu-content">
<media-menu-radio-group class="media-menu-radio-group" aria-label="${LABEL}">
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

/** A source item: its index, and its label as text (the integrator's text, never markup). */
function item(label: string, index: number): DocumentFragment {
  const fragment = document.createRange().createContextualFragment(itemTemplate);
  fragment.querySelector('media-menu-radio-item')?.setAttribute('value', String(index));
  fragment.querySelector('[data-part="label"]')?.replaceChildren(label);
  return fragment;
}

// `commandfor` and `trigger` find their element by document ID: unique per menu
let menus = 0;

export function setup({ player, source, loadSource }: FeatureContext): Teardown {
  const { items, current } = source.features.videoSources;
  const fragment = document.createRange().createContextualFragment(template(`cld-vp-sources-${++menus}`));
  const group = fragment.querySelector('media-menu-radio-group') as HTMLElement & { value: string };
  group.append(...items.map(({ label, publicId }, index) => item(label || (publicId as string), index)));
  // `-1` (a source not in the list) checks none
  group.value = String(current);
  const elements = [...fragment.children];

  group.addEventListener('value-change', (event) => {
    const index = Number((event as CustomEvent<{ value: string }>).detail.value);
    const picked = items[index];
    if (!picked || index === current) return;
    const focused = elements.some((element) => element.contains(document.activeElement));
    loadSource(...itemSource(picked, items));
    // The menu goes with the source, and the control bar hides until the new one starts: the play button in the
    // center takes the focus
    if (focused) player.querySelector<HTMLElement>('.video-controls-center-play')?.focus();
  });

  const end = player.querySelector('.video-controls-row > .video-controls-group:last-child') as Element;
  // After the speed button, before the chapters and captions buttons, also when those load later (each goes after
  // the ones before it)
  const speed = end.querySelector(':scope > .media-menu-rate-popup');
  if (speed) speed.after(fragment);
  else end.prepend(fragment);

  return () => {
    for (const element of elements) element.remove();
  };
}
