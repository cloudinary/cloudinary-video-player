// The download button (T106) on the real layer: placement, the preparing state while Cloudinary answers 423, the
// download, and nothing left after a source change.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { downloadingIcon } from '../../../src/icons/downloading.ts';
import { DEMO, LIVE, type MountedLayer, mountLayer, nameOf, unmountLayers } from '../helpers/layer.ts';

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  unmountLayers();
});

const buttonOf = ({ root }: MountedLayer): HTMLButtonElement | null => root.querySelector('.cld-download-button');
const iconName = (mounted: MountedLayer): string | null | undefined => buttonOf(mounted)?.querySelector('media-icon')?.getAttribute('name');

/** A layer with the controls, loading the MP4 of `sea_turtle`. */
function load(options = {}): MountedLayer {
  const mounted = mountLayer({ controls: true, ...options });
  mounted.layer.source(DEMO.seaTurtle, { sourceTypes: ['mp4'] });
  return mounted;
}

// Features set up as their chunks load (`create.ts`). Once both chunks are loaded (the earlier tests load them; `import()`
// loads each once per page), that is the `FEATURES` order: the download button, then the logo. So once the logo of a
// source is there, its download button is too, if it has one
const logoOf = ({ root }: MountedLayer): Element | null => root.querySelector('.cld-logo');

/** Answers the download checks (`HEAD`) with `statuses` in turn; other requests go out. */
function answerChecks(statuses: number[]): string[] {
  const checks: string[] = [];
  const network = window.fetch.bind(window);
  vi.spyOn(window, 'fetch').mockImplementation((input, init) => {
    if (init?.method !== 'HEAD') return network(input, init);
    checks.push(String(input));
    return Promise.resolve(new Response(null, { status: statuses.shift() ?? 200 }));
  });
  return checks;
}

/** Records the download links the feature clicks, without leaving the page. */
function catchDownloads(): string[] {
  const saved: string[] = [];
  vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) {
    saved.push(`${this.href} download=${this.getAttribute('download')}`);
  });
  return saved;
}

describe('download button', () => {
  it('goes at the end of the control bar before fullscreen, with a label, a tooltip and the icon (v4)', async () => {
    const mounted = load({ download: true });
    await expect.poll(() => buttonOf(mounted), LIVE).not.toBeNull();
    await expect.poll(() => logoOf(mounted), LIVE).not.toBeNull();
    const button = buttonOf(mounted) as HTMLButtonElement;
    expect([button.type, nameOf(button), nameOf(button.nextElementSibling)]).toEqual(['button', 'Download video', 'Download video']);
    expect(button.nextElementSibling?.nextElementSibling?.localName).toBe('media-fullscreen-button');
    expect(button.parentElement?.lastElementChild?.classList.contains('cld-logo')).toBe(true);
    await expect.poll(() => button.querySelector('media-icon svg'), LIVE).not.toBeNull();
  });

  it('waits while Cloudinary prepares the file, then downloads it once', async () => {
    const mounted = load({ download: true });
    await expect.poll(() => buttonOf(mounted), LIVE).not.toBeNull();
    const checks = answerChecks([423, 200]);
    const saved = catchDownloads();
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    // A direct click: the control bar hides until the video starts
    buttonOf(mounted)?.click();
    await vi.waitFor(() => expect(checks).toHaveLength(1));
    buttonOf(mounted)?.click();
    expect([nameOf(buttonOf(mounted)), nameOf(buttonOf(mounted)?.nextElementSibling), iconName(mounted), saved]).toEqual(['Download is being prepared', 'Download is being prepared', 'downloading', []]);
    const busyShape = new DOMParser().parseFromString(downloadingIcon, 'image/svg+xml').querySelector('path')?.getAttribute('d');
    await expect.poll(() => buttonOf(mounted)?.querySelector('media-icon path')?.getAttribute('d'), LIVE).toBe(busyShape);

    await vi.advanceTimersByTimeAsync(10_000);
    await vi.waitFor(() => expect(saved).toHaveLength(1));
    expect(checks).toHaveLength(2);
    expect(saved[0]).toMatch(/^https:\/\/res\.cloudinary\.com\/demo\/video\/upload\/fl_streaming_attachment:sea_turtle,vc_h264\/sea_turtle\.mp4(\?.*)? download=$/);
    expect(checks[0]).toBe(saved[0]?.replace(/ download=$/, ''));
    expect([nameOf(buttonOf(mounted)), iconName(mounted)]).toEqual(['Download video', 'download']);
  });

  it('[qa:VIDEO-21579/download-busy-ends risk:medium] ends the busy state after a failed check, and after the last 423', async () => {
    const mounted = load({ download: true });
    await expect.poll(() => buttonOf(mounted), LIVE).not.toBeNull();
    const saved = catchDownloads();
    const network = window.fetch.bind(window);
    vi.spyOn(window, 'fetch').mockImplementation((input, init) =>
      (init?.method === 'HEAD' ? Promise.reject(new TypeError('Failed to fetch')) : network(input, init)));
    buttonOf(mounted)?.click();
    await vi.waitFor(() => expect(saved).toHaveLength(1));
    expect(iconName(mounted)).toBe('download');

    vi.restoreAllMocks();
    const checks = answerChecks(Array.from({ length: 60 }, () => 423));
    const more = catchDownloads();
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    buttonOf(mounted)?.click();
    await vi.advanceTimersByTimeAsync(59 * 10_000);
    await vi.waitFor(() => expect(more).toHaveLength(1));
    expect([checks.length, iconName(mounted)]).toEqual([60, 'download']);
  });

  it('goes before the logo when the fullscreen button is hidden (`controlBar.fullscreenToggle: false`)', async () => {
    const mounted = load({ download: true, controlBar: { fullscreenToggle: false } });
    await expect.poll(() => logoOf(mounted), LIVE).not.toBeNull();
    const button = buttonOf(mounted) as HTMLButtonElement;
    expect(button.nextElementSibling?.nextElementSibling?.classList.contains('cld-logo')).toBe(true);
  });

  it('goes away on a source without `download`, and stops checking a file of the old source', async () => {
    const mounted = load({ download: true });
    await expect.poll(() => buttonOf(mounted), LIVE).not.toBeNull();
    const checks = answerChecks([423, 200]);
    const saved = catchDownloads();
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    buttonOf(mounted)?.click();
    await vi.waitFor(() => expect(checks).toHaveLength(1));
    mounted.layer.source(DEMO.dog, { sourceTypes: ['mp4'], download: false });
    expect(buttonOf(mounted)).toBeNull();
    await expect.poll(() => logoOf(mounted), LIVE).not.toBeNull();
    expect(buttonOf(mounted)).toBeNull();
    await vi.advanceTimersByTimeAsync(20_000);
    expect([checks.length, saved]).toEqual([1, []]);
  });

  it('is not there without `download`, nor for a raw URL', async () => {
    const mounted = load();
    await expect.poll(() => logoOf(mounted), LIVE).not.toBeNull();
    expect(buttonOf(mounted)).toBeNull();
    mounted.layer.source('https://res.cloudinary.com/demo/video/upload/dog.mp4', { download: true });
    await expect.poll(() => logoOf(mounted), LIVE).not.toBeNull();
    expect(buttonOf(mounted)).toBeNull();
  });
});
