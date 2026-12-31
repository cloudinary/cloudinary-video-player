// Small DOM helpers. Text goes in with textContent only; the icons are constant path data.

type Props<K extends keyof HTMLElementTagNameMap> = Partial<Omit<HTMLElementTagNameMap[K], 'dataset'>> & { dataset?: Record<string, string> };

export const byId = <T extends HTMLElement = HTMLElement>(id: string): T => document.getElementById(id) as T;

/** `document.createElement` with properties and children. */
export const el = <K extends keyof HTMLElementTagNameMap>(tag: K, { dataset, ...props }: Props<K> = {}, ...children: Array<Node | string>): HTMLElementTagNameMap[K] => {
  const node = Object.assign(document.createElement(tag), props);
  Object.assign(node.dataset, dataset);
  node.append(...children);
  return node;
};

// 16 × 16, stroked with currentColor (workbench.css)
const CIRCLE_6 = 'M2 8a6 6 0 1 0 12 0a6 6 0 1 0-12 0';
const PATHS = {
  play: ['M5 3.2v9.6l7.6-4.8z'],
  rerun: ['M13.2 8.6A5.2 5.2 0 1 1 11.6 4', 'M12.5 1.5v3h-3'],
  link: ['M6.5 9.5l3-3', 'M7.2 4.8l1-1a2.8 2.8 0 0 1 4 4l-1 1M8.8 11.2l-1 1a2.8 2.8 0 0 1-4-4l1-1'],
  copy: ['M6.5 5.5h6a1 1 0 0 1 1 1v6a1 1 0 0 1-1 1h-6a1 1 0 0 1-1-1v-6a1 1 0 0 1 1-1z', 'M3.5 10.5h-1v-8h8v1'],
  keyboard: ['M3 4h10a1.5 1.5 0 0 1 1.5 1.5v5A1.5 1.5 0 0 1 13 12H3a1.5 1.5 0 0 1-1.5-1.5v-5A1.5 1.5 0 0 1 3 4z', 'M4.5 7h.01M7 7h.01M9.5 7h.01M12 7h.01M5 9.8h6'],
  list: ['M2 3.5h12M2 8h12M2 12.5h12'],
  sun: ['M5 8a3 3 0 1 0 6 0a3 3 0 1 0-6 0', 'M8 1v1.5M8 13.5V15M1 8h1.5M13.5 8H15M3 3l1 1M12 12l1 1M3 13l1-1M12 4l1-1'],
  moon: ['M13.5 9.5A5.5 5.5 0 1 1 6.5 2.5a4.5 4.5 0 0 0 7 7z'],
  error: [CIRCLE_6, 'M6 6l4 4M10 6l-4 4'],
  warning: ['M8 2.2l6.2 11H1.8z', 'M8 6.5v3M8 11.3h.01'],
  ready: [CIRCLE_6, 'M5.5 8.2l1.8 1.8 3.3-3.6'],
  loading: ['M8 2a6 6 0 1 1-6 6'],
  chevron: ['M6 4l4 4-4 4'],
  close: ['M4 4l8 8M12 4l-8 8'],
};
export type IconName = keyof typeof PATHS;

const SVG = 'http://www.w3.org/2000/svg';

export const icon = (name: IconName): SVGSVGElement => {
  const svg = document.createElementNS(SVG, 'svg');
  svg.setAttribute('class', `icon icon-${name}`);
  svg.setAttribute('viewBox', '0 0 16 16');
  svg.setAttribute('aria-hidden', 'true');
  for (const d of PATHS[name]) {
    const path = document.createElementNS(SVG, 'path');
    path.setAttribute('d', d);
    svg.append(path);
  }
  return svg;
};

/** Puts the icon named by `data-icon` first in each element under `root`. */
export const fillIcons = (root: ParentNode = document): void => {
  for (const node of root.querySelectorAll<HTMLElement>('[data-icon]')) {
    node.querySelector(':scope > .icon')?.remove();
    node.prepend(icon(node.dataset.icon as IconName));
  }
};
