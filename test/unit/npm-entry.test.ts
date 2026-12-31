import { readFile } from 'node:fs/promises';
import { posix } from 'node:path';
import { describe, expect, it } from 'vitest';

// The built npm entry (`npm run build` first) imports in Node without a DOM (test-plan.md §3).
// The package name resolves through the exports map to dist/ at run time; tsc maps it to src/.
describe('npm entry', () => {
  it('imports in Node without a DOM', async () => {
    expect(globalThis.document).toBeUndefined();
    await expect(import('cloudinary-video-player')).resolves.toBeDefined();
  });

  it('[qa:VIDEO-21579/v4-default-import risk:high] v4 code `import cloudinary from …; cloudinary.videoPlayer(…)` finds the four factories', async () => {
    const { default: cloudinary, videoPlayer, videoPlayers, player, players } = await import('cloudinary-video-player');
    expect(cloudinary).toEqual({ videoPlayer, videoPlayers, player, players });
  });

  it('exports the files the package.json exports map names', async () => {
    const { exports } = JSON.parse(await readFile('package.json', 'utf8'));
    const files = [exports['.'].types, exports['.'].default, exports['./cld-video-player.min.css'], exports['./player.min.css'], exports['./schema.json']];
    await Promise.all(files.map((file: string) => expect(readFile(file)).resolves.toBeDefined()));
  });
});

// The poster request waits for this code: one more static import is one more round trip before it.
describe('start file (esm/start.js)', () => {
  const importsOf = async (file: string): Promise<(string | undefined)[]> =>
    [...(await readFile(`dist/${file}`, 'utf8')).matchAll(/\b(?:from|import)\s*["'`]([^"'`]+)["'`]/g)].map(([, path]) => path);

  it('holds all the code of the options and the poster, and the CDN script asks for it by URL', async () => {
    expect(await importsOf('esm/options.js')).toEqual(['./start.js']);
    expect(await importsOf('esm/poster.js')).toEqual(['./start.js']);
    expect(await importsOf('esm/start.js')).toEqual([]);
    expect(await readFile('dist/player.min.js', 'utf8')).toContain('esm/start.js');
  });

  it('stays out of the npm entry and the files it imports', async () => {
    const found = new Set(['index.js']);
    for (const file of found) for (const path of await importsOf(file)) found.add(posix.join(posix.dirname(file), path as string));
    expect(found.size).toBeGreaterThan(1);
    expect([...found]).not.toContain('esm/start.js');
  });
});
