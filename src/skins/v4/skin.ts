// Registers the elements and icons of the first-load skin (template.ts), from the Video.js 10.7.0
// Compat skin's `skin.ts`. Feature UI registers its own elements in its chunk (design B).
// The CSS is in skin.css, which the player CSS file imports (contracts/distribution.md).
// The layer calls `defineSkin()`: the package marks only CSS as having side effects, so a bundler drops
// a bare import of this module, and with it every element of the skin.
import '@videojs/html/i18n';
import '@videojs/html/ui/container';
import '@videojs/html/ui/poster';
import '@videojs/html/ui/buffering-indicator';
import '@videojs/html/ui/controls';
import '@videojs/html/ui/controls-backdrop';
import '@videojs/html/ui/controls-content';
import '@videojs/html/ui/controls-group';
import '@videojs/html/ui/tooltip-group';
import '@videojs/html/ui/tooltip';
import '@videojs/html/ui/tooltip-label';
import '@videojs/html/ui/tooltip-shortcut';
import '@videojs/html/ui/pip-button';
import '@videojs/html/ui/fullscreen-button';
import '@videojs/html/ui/seek-button';
import '@videojs/html/ui/play-button';
import '@videojs/html/ui/time-slider';
import '@videojs/html/ui/slider-track';
import '@videojs/html/ui/slider-buffer';
import '@videojs/html/ui/slider-fill';
import '@videojs/html/ui/slider-thumb';
import '@videojs/html/ui/slider-preview';
import '@videojs/html/ui/slider-thumbnail';
import '@videojs/html/ui/slider-value';
import '@videojs/html/ui/mute-button';
import '@videojs/html/ui/volume-popover';
import '@videojs/html/ui/volume-slider';
import '@videojs/html/ui/time-group';
import '@videojs/html/ui/time';
import '@videojs/html/ui/time-separator';
import '@videojs/html/ui/hotkey';
import '@videojs/html/ui/gesture';
import '@videojs/html/ui/status-announcer';
import '@videojs/html/ui/volume-indicator';
import '@videojs/html/ui/volume-indicator-fill';
import '@videojs/html/ui/volume-indicator-value';
import '@videojs/html/ui/status-indicator';
import '@videojs/html/ui/status-indicator-value';
import '@videojs/html/ui/seek-indicator';
import '@videojs/html/ui/seek-indicator-value';
import { registerIcons } from '@videojs/html/icons';
import { chevronIcon, restartIcon, spinnerIcon } from '@videojs/html/icons/compat';
import { captionsOffIcon } from '../../icons/captions-off.js';
import { captionsOnIcon } from '../../icons/captions-on.js';
import { fullscreenEnterIcon } from '../../icons/fullscreen-enter.js';
import { fullscreenExitIcon } from '../../icons/fullscreen-exit.js';
import { pauseIcon } from '../../icons/pause.js';
import { pipEnterIcon } from '../../icons/pip-enter.js';
import { pipExitIcon } from '../../icons/pip-exit.js';
import { playIcon } from '../../icons/play.js';
import { seekBackwardIcon } from '../../icons/seek-backward.js';
import { seekForwardIcon } from '../../icons/seek-forward.js';
import { volumeHighIcon } from '../../icons/volume-high.js';
import { volumeLowIcon } from '../../icons/volume-low.js';
import { volumeOffIcon } from '../../icons/volume-off.js';

/** Registers the skin's icons (the v4 ones, and the Compat ones v4 had none for); importing this module registers its elements. */
export function defineSkin(): void {
  registerIcons('compat', {
    'captions-off': captionsOffIcon,
    'captions-on': captionsOnIcon,
    chevron: chevronIcon,
    'fullscreen-enter': fullscreenEnterIcon,
    'fullscreen-exit': fullscreenExitIcon,
    pause: pauseIcon,
    'pip-enter': pipEnterIcon,
    'pip-exit': pipExitIcon,
    play: playIcon,
    restart: restartIcon,
    'seek-backward': seekBackwardIcon,
    'seek-forward': seekForwardIcon,
    spinner: spinnerIcon,
    'volume-high': volumeHighIcon,
    'volume-low': volumeLowIcon,
    'volume-off': volumeOffIcon,
  });
}
