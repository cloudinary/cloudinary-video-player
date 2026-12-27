// The settings menu of the Video.js 10.7.0 Compat skin template (Apache-2.0): its Quality and Audio
// parts. The skin CSS already styles it (skin.css, `.media-menu-*`), so this chunk has no CSS. The
// radio groups hide when there is nothing to choose, and the gear hides when both do.
import '@videojs/html/ui/menu';
import '@videojs/html/ui/menu-content';
import '@videojs/html/ui/menu-item';
import '@videojs/html/ui/menu-separator';
import '@videojs/html/ui/menu-radio-item';
import '@videojs/html/ui/menu-item-indicator';
import '@videojs/html/ui/quality-radio-group';
import '@videojs/html/ui/audio-track-radio-group';
import { registerIcons } from '@videojs/html/icons';
import { speechIcon, switchesIcon } from '@videojs/html/icons/compat';
import { checkIcon } from '../../icons/check.js';
import { settingsIcon } from '../../icons/settings.js';

// The v4 gear and check; the Compat icons where v4 had none
registerIcons('compat', { check: checkIcon, gear: settingsIcon, speech: speechIcon, switches: switchesIcon });

// `type="button"`: never submits a form the integrator put the player in
const template = (id: string): string => `
<button type="button" commandfor="${id}-popup" class="media-button media-settings-button" id="${id}-trigger">
<media-icon family="compat" name="gear" class="media-button-icon media-settings-button-icon">
</media-icon>
<media-text class="media-settings-button-label" token="menu.settings">Settings</media-text>
</button>
<media-tooltip trigger="${id}-trigger" side="top" class="media-popup media-popup-safe-area media-popup-transition media-tooltip-popup">
<media-text token="menu.settings">Settings</media-text>
</media-tooltip>
<media-menu side="top" align="center" class="media-popup media-popup-safe-area media-menu-popup media-menu-resizable-popup" id="${id}-popup">
<media-menu-content class="media-menu-content">
<media-menu-item commandfor="${id}-quality" class="media-menu-item">
<media-icon family="compat" name="switches" class="media-menu-trigger-icon">
</media-icon>
<media-text token="menu.quality">Quality</media-text>
<span class="media-menu-hint">
<span data-part="value" class="media-menu-hint-label">
</span>
<media-icon family="compat" name="chevron" class="media-menu-forward-chevron">
</media-icon>
</span>
</media-menu-item>
<media-menu-content class="media-menu-content" id="${id}-quality">
<media-menu-item class="media-menu-back-item">
<media-icon family="compat" name="chevron" class="media-menu-back-chevron">
</media-icon>
<media-text token="menu.quality">Quality</media-text>
</media-menu-item>
<media-menu-separator class="media-menu-separator">
</media-menu-separator>
<media-quality-radio-group class="media-menu-radio-group">
<template>
<media-menu-radio-item class="media-menu-radio-item">
<span>
<span data-part="label">
</span>
<sup data-part="tier" class="media-menu-tier">
</sup>
</span>
<span data-part="badge" class="media-menu-badge">
</span>
<media-menu-item-indicator force-mount class="media-menu-indicator">
<media-icon family="compat" name="check" class="media-menu-radio-icon">
</media-icon>
</media-menu-item-indicator>
</media-menu-radio-item>
</template>
</media-quality-radio-group>
</media-menu-content>
<media-menu-item commandfor="${id}-audio" class="media-menu-item">
<media-icon family="compat" name="speech" class="media-menu-trigger-icon">
</media-icon>
<media-text token="menu.audio">Audio</media-text>
<span class="media-menu-hint">
<span data-part="value" class="media-menu-hint-label">
</span>
<media-icon family="compat" name="chevron" class="media-menu-forward-chevron">
</media-icon>
</span>
</media-menu-item>
<media-menu-content class="media-menu-content" id="${id}-audio">
<media-menu-item class="media-menu-back-item">
<media-icon family="compat" name="chevron" class="media-menu-back-chevron">
</media-icon>
<media-text token="menu.audio">Audio</media-text>
</media-menu-item>
<media-menu-separator class="media-menu-separator">
</media-menu-separator>
<media-audio-track-radio-group class="media-menu-radio-group">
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
</media-audio-track-radio-group>
</media-menu-content>
</media-menu-content>
</media-menu>`;

// `commandfor` and `trigger` find their element by document ID: unique per menu
let menus = 0;

/** Adds the settings menu to the control bar; the returned function removes it. */
export function addSettingsMenu(player: HTMLElement): () => void {
  const fragment = document.createRange().createContextualFragment(template(`cld-vp-settings-${++menus}`));
  const elements = [...fragment.children];
  const end = player.querySelector('.video-controls-row > .video-controls-group:last-child') as Element;
  const menu = fragment.querySelector('media-menu') as HTMLElement;
  const rows = [...menu.querySelectorAll<HTMLElement>(':scope > media-menu-content > media-menu-item')];
  // One click, as v4: with one choice only (mostly Quality, no Audio), the menu opens its list as it focuses its row,
  // so the keyboard follows, and hides the way back to a page of one row
  for (const row of rows) {
    row.addEventListener('focus', () => {
      const single = rows.filter(({ hidden }) => !hidden).length === 1;
      for (const back of menu.querySelectorAll<HTMLElement>('.media-menu-back-item, .media-menu-separator')) back.hidden = single;
      if (single) row.click();
    });
  }
  // After picture-in-picture, before fullscreen (the v4 order), so the logo stays last whichever loads first
  end.insertBefore(fragment, end.querySelector(':scope > media-fullscreen-button'));
  return () => {
    for (const element of elements) element.remove();
  };
}
