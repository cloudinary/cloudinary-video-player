// `playbackRates` (T085): the speed button and its menu of the Video.js 10.7.0 Compat audio skin template
// (Apache-2.0), at the start of the control bar's end group, as the v4 speed button. The skin CSS styles it.
import '@videojs/html/ui/menu';
import '@videojs/html/ui/menu-content';
import '@videojs/html/ui/menu-radio-item';
import '@videojs/html/ui/menu-item-indicator';
import '@videojs/html/ui/playback-rate-button';
import '@videojs/html/ui/playback-rate-radio-group';
import { registerIcons } from '@videojs/html/icons';
import { checkIcon } from '../../icons/check.js';
import type { FeatureContext, Teardown } from '../../player/context.js';
import { markCurrentItemOnKey, type MenuElement } from '../shared/menu-keys.js';

registerIcons('compat', { check: checkIcon });

const template = (id: string): string => `
<media-playback-rate-button commandfor="${id}-popup" class="media-button media-playback-rate-button" id="${id}-trigger">
<span data-part="value" class="media-playback-rate-button-label">
</span>
</media-playback-rate-button>
<media-tooltip trigger="${id}-trigger" side="top" class="media-popup media-popup-safe-area media-popup-transition media-tooltip-popup">
<media-text token="menu.speed">Speed</media-text>
</media-tooltip>
<media-menu side="top" align="center" class="media-popup media-popup-safe-area media-menu-popup media-menu-rate-popup" id="${id}-popup">
<media-menu-content class="media-menu-content">
<media-playback-rate-radio-group class="media-menu-radio-group">
<template>
<media-menu-radio-item class="media-menu-radio-item">
<span data-part="label">
</span>
<media-menu-item-indicator force-mount class="media-menu-indicator">
<media-icon family="compat" name="check" class="media-menu-radio-icon">
</media-icon>
</media-menu-item-indicator>
</media-menu-radio-item>
</template>
</media-playback-rate-radio-group>
</media-menu-content>
</media-menu>`;

// `commandfor` and `trigger` find their element by document ID: unique per menu
let menus = 0;

export function setup({ player, options }: FeatureContext): Teardown {
  const fragment = document.createRange().createContextualFragment(template(`cld-vp-rates-${++menus}`));
  // An attribute, not markup: the option is not validated at run time
  const rates = (options.playbackRates as number[]).join(' ');
  for (const element of fragment.querySelectorAll('media-playback-rate-button, media-playback-rate-radio-group')) element.setAttribute('rates', rates);
  markCurrentItemOnKey(fragment.querySelector('media-playback-rate-button') as Element, fragment.querySelector('media-menu') as MenuElement);
  const elements = [...fragment.children];
  (player.querySelector('.video-controls-row > .video-controls-group:last-child') as Element).prepend(fragment);
  return () => {
    for (const element of elements) element.remove();
  };
}
