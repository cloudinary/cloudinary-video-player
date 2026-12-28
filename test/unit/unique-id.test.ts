import { expect, it, vi } from 'vitest';

it('gives other IDs in another bundle on the page', async () => {
  const load = async () => (await import('../../src/core/unique-id.ts')).uniqueId;
  const first = await load();
  vi.resetModules();
  const second = await load();
  const ids = [first('player'), first('player'), second('player'), second('player')];
  expect(new Set(ids).size).toBe(4);
  for (const id of ids) expect(id).toMatch(/^cld-vp-player-[a-z0-9]+-\d$/);
});
