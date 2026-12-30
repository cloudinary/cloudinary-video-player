import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

// The size budgets (gzip; plan.md, "Size budgets"). The chunk names have a hash, so the files come from the imports of the
// built entries. Run `npm run build` first.

/** `file` and every file it imports statically: what the browser loads with it. */
function withImports(file, seen = new Set()) {
  if (seen.has(file)) return seen;
  seen.add(file);
  for (const [, path] of readFileSync(file, 'utf8').matchAll(/\b(?:from|import)\s*["'](\.{1,2}\/[^"']+)["']/g)) {
    withImports(join(dirname(file), path), seen);
  }
  return seen;
}

const chunks = readdirSync('dist/chunks').filter((name) => name.endsWith('.js'));
const player = new Set([...withImports('dist/esm/options.js'), ...withImports('dist/esm/player.js')]);

/** What a lazy chunk of the player adds to the default player. A core module can have a chunk of the same name: both count. */
function added(name) {
  const files = chunks.filter((chunk) => new RegExp(`^${name}-[\\w-]{8}\\.js$`).test(chunk));
  if (!files.length) throw new Error(`size-limit: no chunk "${name}" in dist/chunks`);
  return [...new Set(files.flatMap((file) => [...withImports(join('dist/chunks', file))]))].filter((path) => !player.has(path));
}

const features = readdirSync('src/features', { withFileTypes: true })
  .filter((entry) => entry.isDirectory() && entry.name !== 'shared')
  .map((entry) => entry.name);

// A feature with a menu brings the Video.js menu, and `cloudinary-analytics` its SDK
const FEATURE_LIMIT = '4 KB';
const LARGER = {
  adaptive: '15 KB',
  captions: '14 KB',
  chapters: '14 KB',
  'cloudinary-analytics': '6 KB',
  'playback-rates': '13 KB',
  'source-switcher': '11 KB',
};

export default [
  { name: 'Loader (player.min.js)', path: 'dist/player.min.js', limit: '9 KB' },
  { name: 'Default CSS (player.min.css)', path: 'dist/player.min.css', limit: '14 KB' },
  { name: 'Default player (loader, CSS and main chunks)', path: ['dist/player.min.js', 'dist/player.min.css', ...player], limit: '106 KB' },
  { name: 'hls.js engine', path: added('hlsjs-video'), limit: '205 KB' },
  { name: 'dash.js engine', path: added('dash-video'), limit: '245 KB' },
  ...features.map((name) => ({ name: `Feature: ${name}`, path: added(name), limit: LARGER[name] ?? FEATURE_LIMIT })),
].map((check) => ({ ...check, gzip: true }));
