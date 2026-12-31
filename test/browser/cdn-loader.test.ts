import { afterEach, expect, it } from 'vitest';

// The loader runs as a classic script and takes its folder from `document.currentScript`, which is null in a module.
afterEach(() => {
  delete (document as { currentScript?: unknown }).currentScript;
});

it('adds the factories to window.cloudinary and keeps an existing one (contracts/distribution.md)', async () => {
  Object.defineProperty(document, 'currentScript', { configurable: true, value: { src: `${location.origin}/cdn/player.min.js` } });
  const existing = { keep: true };
  (window as Window & { cloudinary?: object }).cloudinary = existing;
  await import('../../src/entries/cdn-loader.ts');
  expect((window as Window & { cloudinary?: object }).cloudinary).toBe(existing);
  expect(existing).toMatchObject({ keep: true, videoPlayer: expect.any(Function), player: expect.any(Function) });
  // The connection for the poster opens while the code loads
  expect(document.head.querySelector('link[rel="preconnect"]')?.getAttribute('href')).toBe('https://res.cloudinary.com');
});
