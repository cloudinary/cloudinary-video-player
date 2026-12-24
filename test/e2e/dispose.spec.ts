import { expect, test } from './fixtures/example-page.ts';
import { waitForReady } from './fixtures/player.ts';

type Counts = { listeners: number; intervals: number; elements: number };

declare global {
  interface Window {
    leakCounts(): Counts;
    disposed: Array<WeakRef<HTMLVideoElement>>;
    posterKept?: number;
  }
}

// Counts what keeps a disposed player alive from the page: window and document listeners, and intervals. Observers are
// not counted: Video.js 10 sliders and the poster keep observing their own detached elements, which does not keep
// them alive (the garbage check below proves it).
function countLeaks(): void {
  const listeners = new Set<string>();
  for (const target of [window, document]) {
    const add = target.addEventListener.bind(target);
    const remove = target.removeEventListener.bind(target);
    const key = (type: string, listener: unknown, options?: boolean | EventListenerOptions): string =>
      `${target === window ? 'w' : 'd'}:${type}:${typeof options === 'object' ? Boolean(options.capture) : Boolean(options)}:${listenerId(listener)}`;
    target.addEventListener = (type: string, listener: EventListenerOrEventListenerObject, options?: boolean | AddEventListenerOptions) => {
      // A `{ once }` or `signal` listener ends by itself: it cannot leak past an abort or its event
      if (!(typeof options === 'object' && (options.once || options.signal))) listeners.add(key(type, listener, options));
      add(type, listener, options);
    };
    target.removeEventListener = (type: string, listener: EventListenerOrEventListenerObject, options?: boolean | EventListenerOptions) => {
      listeners.delete(key(type, listener, options));
      remove(type, listener, options);
    };
  }
  const ids = new WeakMap<object, number>();
  let next = 0;
  function listenerId(listener: unknown): number {
    if (!listener || typeof listener !== 'object' && typeof listener !== 'function') return -1;
    if (!ids.has(listener)) ids.set(listener, next++);
    return ids.get(listener)!;
  }

  const intervals = new Set<number>();
  const setInterval = window.setInterval.bind(window);
  const clearInterval = window.clearInterval.bind(window);
  window.setInterval = ((...args: Parameters<typeof window.setInterval>) => {
    const id = setInterval(...args);
    intervals.add(id);
    return id;
  }) as typeof window.setInterval;
  window.clearInterval = ((id?: number) => {
    if (id !== undefined) intervals.delete(id);
    clearInterval(id);
  }) as typeof window.clearInterval;

  window.leakCounts = () => ({
    listeners: listeners.size,
    intervals: intervals.size,
    elements: document.getElementsByTagName('*').length,
  });
}

// S19 (SC-010, FR-005): create, wait for ready and dispose, many times; nothing is left behind
test('[qa:VIDEO-21579/dispose-leaves-nothing risk:high] 100 create and dispose cycles leave no listener, interval or element, and free every player', async ({ examplePage, page, browserName }) => {
  // The garbage check needs a forced collection, which only Chromium's DevTools protocol gives
  test.skip(browserName !== 'chromium', 'Needs the Chromium DevTools protocol');
  test.setTimeout(180_000);
  await page.addInitScript(countLeaks);
  await examplePage.open('minimal-v4');
  // The page's own player settles first: its late elements and listeners are not ours
  await waitForReady(page);
  let last = '';
  await expect.poll(async () => last === (last = JSON.stringify(await page.evaluate(() => window.leakCounts()))), { intervals: [500] }).toBe(true);

  const cycles = (count: number): Promise<Counts> =>
    page.evaluate(async (total) => {
      const { cloudinary } = window as unknown as {
        cloudinary: { videoPlayer(target: HTMLVideoElement, options: object, ready: () => void): { dispose(): void } };
      };
      for (let index = 0; index < total; index++) {
        const video = Object.assign(document.createElement('video'), { muted: true });
        document.body.append(video);
        await new Promise<void>((resolve) => {
          const player = cloudinary.videoPlayer(video, { cloudName: 'demo', publicId: 'sea_turtle', preload: 'none' }, () => {
            // Dispose once the poster has loaded (F3): a loaded picture must not keep the player, and dispose clears it
            const poster = video.closest('.cld-video-player')?.querySelector<HTMLImageElement>('.media-poster-image');
            const disposeWhenLoaded = (): void => {
              if (!poster?.getAttribute('src') || !poster.complete || !poster.naturalWidth) return void setTimeout(disposeWhenLoaded, 50);
              player.dispose();
              if (poster.hasAttribute('src')) window.posterKept = (window.posterKept ?? 0) + 1;
              resolve();
            };
            disposeWhenLoaded();
          });
        });
        video.remove();
        (window.disposed ??= []).push(new WeakRef(video));
      }
      return window.leakCounts();
    }, count);

  // The first player loads the lazy chunks, which may keep one-time module state
  const baseline = await cycles(1);
  expect(await cycles(100)).toEqual(baseline);
  // Every disposed player let go of its poster picture
  expect(await page.evaluate(() => window.posterKept ?? 0)).toBe(0);

  // Nothing holds a disposed player: after a full garbage collection, every one of its <video> elements is gone. Chrome
  // keeps a media element with a cancelled load for a while, and the Video.js 10 controls keep a 2-second idle timer:
  // measured, all 100 are free within 30 s
  const session = await page.context().newCDPSession(page);
  await expect
    .poll(async () => {
      await session.send('HeapProfiler.collectGarbage');
      return page.evaluate(() => window.disposed.filter((ref) => ref.deref()).length);
    }, { timeout: 45_000, intervals: [2_000] })
    .toBe(0);
});
