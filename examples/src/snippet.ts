import type { PresetPlayer } from '../presets/index.ts';

export type Delivery = 'cdn' | 'npm' | 'element';

const CDN = 'https://cdn.jsdelivr.net/npm/cloudinary-video-player@5/dist';
const kebab = (key: string): string => key.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`);
const literal = (value: unknown): string => (typeof value === 'string' ? `'${value}'` : JSON.stringify(value));
const htmlAttribute = ([name, value]: readonly [string, string]): string => (value ? `${name}="${value.replaceAll('"', '&quot;')}"` : name);

/** The `<cld-video-player>` attributes of a player: its options, the source as `public-id`, and `controls muted` as on the `<video>`. */
export const elementAttributes = (player: PresetPlayer): Array<readonly [string, string]> => [
  ...Object.entries({ ...player.options, ...(player.source && { publicId: player.source }) })
    .filter(([, value]) => value !== undefined)
    .map(([key, value]) => [kebab(key), typeof value === 'object' ? JSON.stringify(value) : String(value)] as const),
  ['controls', ''],
  ['muted', ''],
];

const calls = (player: PresetPlayer): string =>
  (player.calls ?? []).map(([method, ...args]) => `\nplayer.${method}(${args.map(literal).join(', ')});`).join('');

/** The code a customer writes for one player in the given delivery mode. */
export const snippet = (id: string, player: PresetPlayer, delivery: Delivery): string => {
  if (delivery === 'element') {
    const script = player.calls ? `\n<script>\n  const player = document.getElementById('${id}').player;${calls(player).replaceAll('\n', '\n  ')}\n</script>` : '';
    const attributes = elementAttributes(player).map(htmlAttribute).join(' ');
    return `<script src="${CDN}/player.min.js"></script>\n<link rel="stylesheet" href="${CDN}/player.min.css">\n\n<cld-video-player id="${id}" ${attributes}></cld-video-player>${script}`;
  }
  const options = JSON.stringify(player.options, null, 2).replaceAll('\n', '\n  ');
  const source = player.source ? `\nplayer.source('${player.source}');` : '';
  // `player()` returns a Promise: it settles once the saved configuration applies
  const saved = player.factory === 'player';
  const factory = delivery === 'npm' ? (saved ? 'createPlayer' : 'videoPlayer') : `cloudinary.${player.factory ?? 'videoPlayer'}`;
  const create = `const player = ${saved ? 'await ' : ''}${factory}('${id}', ${options});${source}${calls(player)}`;
  if (delivery === 'npm') {
    return `import { ${saved ? 'player as createPlayer' : 'videoPlayer'} } from 'cloudinary-video-player';\nimport 'cloudinary-video-player/cld-video-player.min.css';\n\n// <video id="${id}" class="cld-video-player" controls muted></video>\n${create}`;
  }
  // A classic script cannot `await` at top level; a module script runs after the loader script
  return `<link rel="stylesheet" href="${CDN}/player.min.css">\n<script src="${CDN}/player.min.js"></script>\n\n<video id="${id}" class="cld-video-player" controls muted></video>\n<script${saved ? ' type="module"' : ''}>\n  ${create.replaceAll('\n', '\n  ')}\n</script>`;
};
