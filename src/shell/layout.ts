/** The ratio of the fluid layout (v4 `fluid`): full width, the height from `--cld-aspect-ratio` (`shell.css`). */
export function setAspectRatio(root: HTMLElement, ratio = '16:9'): void {
  root.style.setProperty('--cld-aspect-ratio', ratio.replace(':', ' / '));
}
