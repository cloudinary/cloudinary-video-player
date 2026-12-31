// The source switcher (T107, v4 `sourceSwitcherButton`): with `videoSources`, a menu button in the control bar lists
// the sources (their `label`, else their public ID) with the current one checked. Picking another one loads it with
// its own options and the same list, as v4 `source()`. The button has the v4 icon. It goes after the speed button and
// before the chapters button, as in v4.
import { registerIcons } from '@videojs/html/icons';
import { itemSource } from '../../core/source/video-sources.js';
import { sourceSwitcherIcon } from '../../icons/source-switcher.js';
import type { FeatureContext, Teardown } from '../../player/context.js';
import { createRadioMenu, radioItem } from '../shared/radio-menu.js';

registerIcons('compat', { 'source-switcher': sourceSwitcherIcon });

export function setup({ player, source, loadSource }: FeatureContext): Teardown {
  const { items, current } = source.features.videoSources;
  // Video.js has no text for it: English until a locale has one (v4 said "Sources")
  const menu = createRadioMenu(player, {
    name: 'cld-source-switcher',
    icons: '<media-icon family="compat" name="source-switcher" class="media-button-icon"></media-icon>',
    token: 'menu.sources',
    text: 'Sources',
    onSelect(value) {
      const index = Number(value);
      const picked = items[index];
      if (!picked || index === current) return;
      const focused = menu.hasFocus();
      loadSource(...itemSource(picked, items));
      // The menu goes with the source, and the control bar hides until the new one starts: the play button in the
      // center takes the focus
      if (focused) player.querySelector<HTMLElement>('.video-controls-center-play')?.focus();
    },
  });
  menu.setItems(items.map(({ label, publicId }, index) => radioItem(String(index), label || (publicId as string))));
  // `-1` (a source not in the list) checks none
  menu.group.value = String(current);
  return menu.remove;
}
