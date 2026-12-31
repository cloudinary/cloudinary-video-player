// The own caption renderer (S-3): the active cues of the selected track, in an overlay inside `<media-container>`
// (over the video, also in fullscreen). The cue markup comes from `getCueAsHTML()`, which the browser parses
// (never `innerHTML`); the `textTracks.options` styles go through CSSOM, which a CSP allows (FR-030). The skin CSS
// gives the v4 look, the themes and the place.
import type { TextTrackOptions } from '../../core/options/types.js';

type Style = Readonly<Record<string, string>>;

const setStyle = (element: HTMLElement, style: Style): void => {
  for (const [name, value] of Object.entries(style)) element.style.setProperty(name, value);
};

// v4 `gravity`: the parts give the row (top, center, else bottom) and the alignment (left, right, else center)
function place(gravity: string): { y: string; x: string } {
  const parts = gravity.split('-');
  const y = ['top', 'center'].find((part) => parts.includes(part)) ?? 'bottom';
  return { y, x: ['left', 'right'].find((part) => parts.includes(part)) ?? 'center' };
}

export interface Overlay {
  /** Shows `cues`. `paced`: a transcript track, whose `<b>` is the spoken word. */
  render(cues: readonly TextTrackCue[], paced: boolean): void;
  remove(): void;
}

/** Adds the overlay to `container`, with the style of `options`. */
export function createOverlay(container: Element, options: TextTrackOptions): Overlay {
  const { theme = 'default', gravity = 'bottom', box, fontFace, fontSize, style = {}, wordHighlightStyle = {} } = options;
  const overlay = document.createElement('div');
  // Any theme gives a class, so a page can style its own theme (v4)
  overlay.className = `cld-captions cld-captions-theme-${theme}`;
  // As the Video.js 8 caption display (v4): readable, never announced
  overlay.setAttribute('aria-live', 'off');
  overlay.setAttribute('aria-atomic', 'true');
  Object.assign(overlay.dataset, place(gravity));
  // v4 `box`: the size, then a move relative to that size, from the top left of the player (never moved by the controls)
  if (box) {
    overlay.dataset.box = '';
    setStyle(overlay, { translate: `${box.x || 0} ${box.y || 0}`, ...(box.width && { width: box.width }), ...(box.height && { height: box.height }) });
  }
  const textStyle: Style = { ...(fontFace && { 'font-family': fontFace }), ...(fontSize && { 'font-size': fontSize }), ...style };
  container.querySelector('media-controls')?.before(overlay);

  return {
    render(cues, paced) {
      overlay.classList.toggle('cld-captions-paced', paced);
      overlay.replaceChildren(...cues.map((cue) => {
        const line = document.createElement('div');
        line.className = 'cld-captions-cue';
        const text = document.createElement('span');
        text.className = 'cld-captions-text';
        setStyle(text, textStyle);
        text.append((cue as VTTCue).getCueAsHTML());
        if (paced) for (const word of text.querySelectorAll('b')) setStyle(word, wordHighlightStyle);
        line.append(text);
        return line;
      }));
    },
    remove: () => overlay.remove(),
  };
}
