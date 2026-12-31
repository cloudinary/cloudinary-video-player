// The title bar (T086) on the real layer: `title`, `description` and `info` as text, and `true` from the asset metadata.
import { afterEach, describe, expect, it, type MockInstance, vi } from 'vitest';
import { utf8ToBase64 } from '../../../src/core/utf8-base64.ts';
import { VERSION } from '../../../src/core/version.ts';
import { DEMO, LIVE, type MountedLayer, mountLayer, unmountLayers } from '../helpers/layer.ts';

afterEach(() => {
  unmountLayers();
  vi.restoreAllMocks();
});

const bar = ({ root }: MountedLayer): HTMLElement | null => root.querySelector('.cld-title-bar');
const lines = (mounted: MountedLayer): string[] =>
  [...(bar(mounted)?.querySelectorAll(':scope > :not([hidden])') ?? [])].map((line) => line.textContent ?? '');

/** A layer with the controls, loading the MP4 of `publicId`. */
function load(sourceOptions = {}, options = {}, publicId: string = DEMO.seaTurtle): MountedLayer {
  const mounted = mountLayer({ controls: true, ...options });
  mounted.layer.source(publicId, { sourceTypes: ['mp4'], ...sourceOptions });
  return mounted;
}

/** Answers the metadata requests with `answer`; other requests go to the network. */
function mockMetadata(answer: () => Promise<Response>): MockInstance<typeof fetch> {
  const network = globalThis.fetch.bind(globalThis);
  return vi.spyOn(globalThis, 'fetch').mockImplementation((input, init) =>
    String(input).includes('/video_metadata/') ? answer() : network(input, init),
  );
}

const json = (body: unknown): Response => new Response(JSON.stringify(body), { headers: { 'Content-Type': 'application/json' } });

describe('title bar', () => {
  it('shows the title and the description as text, never as markup (FR-030)', async () => {
    const mounted = load({ title: '<b>Turtle</b>', description: 'Swims <i>far</i>' });
    await expect.poll(() => lines(mounted), LIVE).toEqual(['<b>Turtle</b>', 'Swims <i>far</i>']);
    expect(bar(mounted)?.querySelector('b, i')).toBeNull();
  });

  it('uses `info.title` and `info.subtitle` when there is no title or description (v4)', async () => {
    const mounted = load({ info: { title: 'Turtle', subtitle: 'Swims', description: 'Not shown' } });
    await expect.poll(() => lines(mounted), LIVE).toEqual(['Turtle', 'Swims']);
  });

  it('shows one line when there is only a description', async () => {
    const mounted = load({ description: 'Swims' });
    await expect.poll(() => lines(mounted), LIVE).toEqual(['Swims']);
  });

  it('shows before the start, and hides with the controls (v4)', async () => {
    const mounted = load({ title: 'Turtle' });
    await expect.poll(() => bar(mounted)?.checkVisibility({ opacityProperty: true }), LIVE).toBe(true);
    mounted.layer.setControls(false);
    expect(bar(mounted)?.checkVisibility()).toBe(false);
  });

  it('has no bar without a title, and a new source drops the old title', async () => {
    const mounted = load({ title: 'Turtle' });
    await expect.poll(() => lines(mounted), LIVE).toEqual(['Turtle']);
    mounted.layer.source(DEMO.dog, { sourceTypes: ['mp4'] });
    expect(bar(mounted)).toBeNull();
  });

  it('reads `true` from the asset metadata, with the v4 URL and header', async () => {
    const fetch = mockMetadata(async () => json({ title: 'Meta title', description: 'Meta description' }));
    const mounted = load({ title: true, description: true });
    await expect.poll(() => lines(mounted), LIVE).toEqual(['Meta title', 'Meta description']);
    const [url, init] = fetch.mock.calls.find(([input]) => String(input).includes('/video_metadata/')) ?? [];
    expect(url).toBe(`https://res.cloudinary.com/demo/_applet_/video_service/video_metadata/upload/${utf8ToBase64(DEMO.seaTurtle)}.json?_s=vp`);
    expect(init?.headers).toEqual({ 'X-Cld-Video-Player-Version': VERSION });
  });

  it('drops the metadata of a previous source', async () => {
    let answer: (response: Response) => void = () => {};
    mockMetadata(() => new Promise((resolve) => (answer = resolve)));
    const mounted = load({ title: true });
    await expect.poll(() => bar(mounted), LIVE).not.toBeNull();
    mounted.layer.source(DEMO.dog, { sourceTypes: ['mp4'], title: 'Dog' });
    await expect.poll(() => lines(mounted), LIVE).toEqual(['Dog']);
    answer(json({ title: 'Turtle' }));
    await new Promise((resolve) => setTimeout(resolve, 100));
    expect(lines(mounted)).toEqual(['Dog']);
  });
});
