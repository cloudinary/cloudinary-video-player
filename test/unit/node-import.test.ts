import { execFile } from 'node:child_process';
import { existsSync } from 'node:fs';
import { promisify } from 'node:util';
import { describe, expect, it } from 'vitest';

// The built package (`npm run build` first) loads in plain Node, without a DOM: server-side rendering
// imports it (FR-031). A child `node` process imports dist/ as a customer's code does, with no Vitest
// transform and no tsconfig path mapping (tsconfig.json maps the package name to src/).
const run = promisify(execFile);

// Imports `specifier`, then prints its export names and the DOM globals it left behind.
const script = (specifier: string): string => `
const module = await import(${JSON.stringify(specifier)});
const dom = ['window', 'document', 'HTMLElement', 'customElements'].filter((name) => name in globalThis);
console.log(JSON.stringify({ exports: Object.keys(module).sort(), dom }));
`;

async function importInNode(specifier: string): Promise<{ exports: string[]; dom: string[]; stderr: string }> {
  const { stdout, stderr } = await run(process.execPath, ['--input-type=module', '--eval', script(specifier)], { cwd: process.cwd() });
  return { ...JSON.parse(stdout), stderr };
}

// contracts/distribution.md: the four factories, the element class, defineElement(); VideoPlayer for `instanceof`.
const PUBLIC_EXPORTS = ['CldVideoPlayer', 'VideoPlayer', 'default', 'defineElement', 'player', 'players', 'videoPlayer', 'videoPlayers'];

describe('built package in Node (FR-031)', () => {
  it('is built', () => {
    expect(existsSync('dist/index.js'), 'dist/index.js is missing: run `npm run build` first').toBe(true);
  });

  it.each(['cloudinary-video-player', './dist/index.js'])('imports %s without errors or DOM globals', async (specifier) => {
    const result = await importInNode(specifier);

    expect(result).toEqual({ exports: PUBLIC_EXPORTS, dom: [], stderr: '' });
  });
});
