import { readFile } from 'node:fs/promises';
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
