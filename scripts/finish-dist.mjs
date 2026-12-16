#!/usr/bin/env node
// Runs after tsdown: the CDN file names that are copies (contracts/distribution.md), schema.json, and the default
// font with its license, which the player CSS loads from `fonts/` next to it (FR-041).
import { copyFile, mkdir } from 'node:fs/promises';

const COPIES = [
  ['dist/player.min.js', 'dist/cld-video-player.min.js'],
  ['dist/player.min.js', 'dist/player-full.min.js'],
  ['dist/player.min.css', 'dist/cld-video-player.min.css'],
  ['schema.json', 'dist/schema.json'],
  ['src/skins/v4/fonts/inter-latin-wght-normal.woff2', 'dist/fonts/inter-latin-wght-normal.woff2'],
  ['src/skins/v4/fonts/LICENSE', 'dist/fonts/LICENSE'],
];

await mkdir('dist/fonts', { recursive: true });
for (const [from, to] of COPIES) {
  await copyFile(from, to);
}
