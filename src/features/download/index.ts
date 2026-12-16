// The download button (T106, v4 share plugin): with `download`, a button at the end of the control bar (before the
// logo) saves the source as an MP4 file. Cloudinary may first prepare the file: while it answers 423, the button
// shows that and asks again, as v4.
import { registerIcons } from '@videojs/html/icons';
import { downloadUrl } from '../../core/source/download.js';
import { downloadIcon } from '../../icons/download.js';
import { downloadingIcon } from '../../icons/downloading.js';
import type { FeatureContext, Teardown } from '../../player/context.js';
import { HIDDEN_LABEL, playerText } from '../shared/text.js';

registerIcons('compat', { download: downloadIcon, downloading: downloadingIcon });

// v4: Cloudinary answers 423 while it prepares the file; ask again every 10 s, up to 60 times
const PREPARING = 423;
const RETRY_MS = 10_000;
const MAX_TRIES = 60;

// Video.js has no text for these: English until a locale has one
const LABEL = ['download.start', 'Download video'] as const;
const PREPARING_LABEL = ['download.preparing', 'Download is being prepared'] as const;

// `trigger` finds its button by document ID: unique per player
let buttons = 0;

// `type="button"`: never submits a form the integrator put the player in
const template = (id: string): string => `
<button type="button" class="media-button cld-download-button" id="${id}">
<media-icon family="compat" name="download" class="media-button-icon">
</media-icon>
</button>
<media-tooltip trigger="${id}" side="top" class="media-popup media-popup-safe-area media-popup-transition media-tooltip-popup"></media-tooltip>`;

const wait = (ms: number, signal: AbortSignal): Promise<void> =>
  new Promise((resolve, reject) => {
    const timer = window.setTimeout(resolve, ms);
    signal.addEventListener('abort', () => {
      window.clearTimeout(timer);
      reject(signal.reason);
    }, { once: true });
  });

/** Resolves when the file is ready, or when Cloudinary stops answering 423 after the last try. */
async function prepared(url: string, signal: AbortSignal): Promise<void> {
  for (let tries = 1; ; tries++) {
    const { status } = await fetch(url, { method: 'HEAD', signal });
    if (status !== PREPARING || tries === MAX_TRIES) return;
    await wait(RETRY_MS, signal);
  }
}

// A download link: the URL's `fl_streaming_attachment` names the file
function save(url: string): void {
  const link = Object.assign(document.createElement('a'), { href: url, download: '' });
  document.body.append(link);
  link.click();
  link.remove();
}

export function setup({ player, source, signal }: FeatureContext): Teardown {
  const url = downloadUrl(source);
  if (!url) return;
  const fragment = document.createRange().createContextualFragment(template(`cld-vp-download-${++buttons}`));
  const parts = [...fragment.children];
  const [button, tooltip] = parts as [HTMLButtonElement, HTMLElement];
  const icon = button.firstElementChild as HTMLElement;
  let preparing = false;
  // A new text for a new label: a Video.js text keeps its first English text
  const setPreparing = (on: boolean): void => {
    preparing = on;
    const [token, english] = on ? PREPARING_LABEL : LABEL;
    icon.setAttribute('name', on ? 'downloading' : 'download');
    button.replaceChildren(icon, playerText(token, english, HIDDEN_LABEL));
    tooltip.replaceChildren(playerText(token, english));
  };
  setPreparing(false);

  button.addEventListener('click', () => {
    if (preparing) return;
    setPreparing(true);
    // A failed check (network, CORS) still downloads: the browser tells the viewer what went wrong
    void prepared(url, signal).catch(() => {}).then(() => {
      if (signal.aborted) return;
      setPreparing(false);
      save(url);
    });
  });

  // Before fullscreen, as v4; with no fullscreen button (`controlBar.fullscreenToggle: false`), before the logo
  const end = player.querySelector('.video-controls-row > .video-controls-group:last-child') as Element;
  end.insertBefore(fragment, end.querySelector(':scope > :is(media-fullscreen-button, .cld-logo)'));
  return () => {
    for (const part of parts) part.remove();
  };
}
