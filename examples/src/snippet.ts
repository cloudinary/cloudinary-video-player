import type { PresetPlayer } from '../presets/index.ts';

export type Delivery = 'cdn' | 'npm' | 'element';

const CDN = 'https://cdn.jsdelivr.net/npm/cloudinary-video-player@5/dist';
const IDENTIFIER = /^[A-Za-z_$][\w$]*$/;
const kebab = (key: string): string => key.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`);
const htmlAttribute = ([name, value]: readonly [string, string]): string => (value ? `${name}="${value.replaceAll('"', '&quot;')}"` : name);

/** An object key as JavaScript writes it: bare when it is an identifier. */
export const keyOf = (key: string): string => (IDENTIFIER.test(key) ? key : JSON.stringify(key));

const inline = (value: unknown): string => {
  if (Array.isArray(value)) return `[${value.map(inline).join(', ')}]`;
  if (value && typeof value === 'object') return `{ ${Object.entries(value).map(([key, item]) => `${keyOf(key)}: ${inline(item)}`).join(', ')} }`;
  return typeof value === 'string' ? `'${value.replaceAll("'", "\\'")}'` : JSON.stringify(value);
};

/** A value as a JavaScript literal: on one line when it is short, else indented by two spaces per level. */
export const pretty = (value: unknown, indent = ''): string => {
  const short = inline(value);
  if (short.length <= 56 || !value || typeof value !== 'object') return short;
  const inner = `${indent}  `;
  const items = Array.isArray(value)
    ? value.map((item) => inner + pretty(item, inner))
    : Object.entries(value).map(([key, item]) => `${inner}${keyOf(key)}: ${pretty(item, inner)}`);
  const [open, close] = Array.isArray(value) ? ['[', ']'] : ['{', '}'];
  return `${open}\n${items.join(',\n')}\n${indent}${close}`;
};

/** The `<cld-video-player>` attributes of a player: its options, and `controls muted` as on the `<video>`. */
export const elementAttributes = (player: PresetPlayer): Array<readonly [string, string]> => [
  ...Object.entries(player.options)
    .filter(([, value]) => value !== undefined)
    .map(([key, value]) => [kebab(key), typeof value === 'object' ? JSON.stringify(value) : String(value)] as const),
  ['controls', ''],
  ['muted', ''],
];

/** `player.method(args);` lines, each after a line break. */
export const callLines = (player: PresetPlayer): string =>
  (player.calls ?? []).map(([method, ...args]) => `\nplayer.${method}(${args.map((arg) => pretty(arg)).join(', ')});`).join('');

// Google's own snippet without its loader script: the hits stay in `dataLayer`, and nothing goes to Google
const GTAG = `// Your page's Google tag. Load https://www.googletagmanager.com/gtag/js with your ID to send the hits.
window.dataLayer = window.dataLayer || [];
window.gtag = function () { dataLayer.push(arguments); };`;

/** The code a customer writes for one player in the given delivery mode; `analytics` needs the page's `gtag` first. */
export const snippet = (id: string, player: PresetPlayer, delivery: Delivery): string => {
  const code = playerSnippet(id, player, delivery);
  if (!player.options.analytics) return code;
  // An import comes first in a module
  if (delivery === 'npm') return code.replace('\n\n', () => `\n\n${GTAG}\n\n`);
  return `<script>\n  ${GTAG.replaceAll('\n', '\n  ')}\n</script>\n${code}`;
};

const playerSnippet = (id: string, player: PresetPlayer, delivery: Delivery): string => {
  if (delivery === 'element') {
    const script = player.calls ? `\n<script>\n  const player = document.getElementById('${id}').player;${callLines(player).replaceAll('\n', '\n  ')}\n</script>` : '';
    const attributes = elementAttributes(player).map(htmlAttribute).join(' ');
    return `<script src="${CDN}/player.min.js"></script>\n<link rel="stylesheet" href="${CDN}/player.min.css">\n\n<cld-video-player id="${id}" ${attributes}></cld-video-player>${script}`;
  }
  // `player()` returns a Promise: it settles once the saved configuration applies
  const saved = player.factory === 'player';
  const factory = delivery === 'npm' ? (saved ? 'createPlayer' : 'videoPlayer') : `cloudinary.${player.factory ?? 'videoPlayer'}`;
  const create = `const player = ${saved ? 'await ' : ''}${factory}('${id}', ${pretty(player.options)});${callLines(player)}`;
  if (delivery === 'npm') {
    return `import { ${saved ? 'player as createPlayer' : 'videoPlayer'} } from 'cloudinary-video-player';\nimport 'cloudinary-video-player/cld-video-player.min.css';\n\n// <video id="${id}" class="cld-video-player" controls muted></video>\n${create}`;
  }
  // A classic script cannot `await` at top level; a module script runs after the loader script
  return `<link rel="stylesheet" href="${CDN}/player.min.css">\n<script src="${CDN}/player.min.js"></script>\n\n<video id="${id}" class="cld-video-player" controls muted></video>\n<script${saved ? ' type="module"' : ''}>\n  ${create.replaceAll('\n', '\n  ')}\n</script>`;
};
