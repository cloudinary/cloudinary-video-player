// The close button of the overlays and the floating player: the skin's button with the v4 close icon, named "Close"
// for assistive technology. Video.js has no "Close" text: English until a locale has one.
import { registerIcons } from '@videojs/html/icons';
import { closeIcon } from '../../icons/close.js';
import { HIDDEN_LABEL, playerText } from './text.js';

registerIcons('compat', { close: closeIcon });

/** A `media-button` with `className`; `type="button"`, so it never submits a form the integrator put the player in. */
export function closeButton(className: string, onClick: () => void): HTMLButtonElement {
  const button = Object.assign(document.createElement('button'), { type: 'button', className: `media-button ${className}` });
  const icon = Object.assign(document.createElement('media-icon'), { className: 'media-button-icon' });
  icon.setAttribute('family', 'compat');
  icon.setAttribute('name', 'close');
  button.append(playerText('common.close', 'Close', HIDDEN_LABEL), icon);
  button.addEventListener('click', onClick);
  return button;
}
