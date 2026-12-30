import { describe, it, expect, beforeAll, afterAll, afterEach, vi } from 'vitest';
import videojs from 'video.js';
import VideoPlayer from '../../src/video-player';
import { getResolveVideoElement, extractOptions } from '../../src/video-player.utils';

describe('AnalyticsPlugin', () => {
  let originalFetch;
  let originalGtag;

  beforeAll(() => {
    originalFetch = global.fetch;
    global.fetch = vi.fn();
  });

  afterAll(() => {
    global.fetch = originalFetch;
  });

  afterEach(() => {
    window.gtag = originalGtag;
  });

  const createPlayer = async (id) => {
    document.body.innerHTML = `<div><video id="${id}" class="video-js"></video></div>`;
    const elem = getResolveVideoElement(id);
    const options = extractOptions(elem, {
      cloudinaryConfig: { cloud_name: 'demo' },
      analytics: true
    });

    const vp = new VideoPlayer(elem, options);
    await new Promise(resolve => vp.videojs.ready(resolve));
    return vp;
  };

  it('calls gtag when it is callable', async () => {
    originalGtag = window.gtag;
    window.gtag = vi.fn();

    const vp = await createPlayer('test-analytics-gtag-callable');
    vp.videojs.trigger('play');

    expect(window.gtag).toHaveBeenCalledWith('event', 'Play', expect.objectContaining({
      event_category: 'Video'
    }));
  });

  it('does not error when gtag becomes non-callable after init', async () => {
    originalGtag = window.gtag;
    window.gtag = vi.fn();

    const vp = await createPlayer('test-analytics-gtag-noncallable');

    // Simulate a consent-management tool / ad-blocker replacing gtag after setup
    window.gtag = 'not-a-function';

    // videojs's event dispatcher catches handler exceptions and logs them via
    // videojs.log.error instead of letting them throw synchronously, so an
    // uncaught TypeError here surfaces as a logged error, not a thrown one.
    const logErrorSpy = vi.spyOn(videojs.log, 'error').mockImplementation(() => {});

    vp.videojs.trigger('play');

    expect(logErrorSpy).not.toHaveBeenCalled();
  });

  it('preserves explicit 0 value on muted volumechange instead of falling back to currentTime', async () => {
    originalGtag = window.gtag;
    window.gtag = vi.fn();

    const vp = await createPlayer('test-analytics-muted-volume');
    vi.spyOn(vp.videojs, 'currentTime').mockReturnValue(42.4);
    vi.spyOn(vp.videojs, 'muted').mockReturnValue(true);

    vp.videojs.trigger('volumechange');

    expect(window.gtag).toHaveBeenCalledWith('event', 'Volume Change', expect.objectContaining({
      event_category: 'Video',
      value: 0
    }));
  });

  it('preserves explicit 0 value on seek events instead of falling back to currentTime', async () => {
    originalGtag = window.gtag;
    window.gtag = vi.fn();

    const vp = await createPlayer('test-analytics-seek-zero');
    vi.spyOn(vp.videojs, 'currentTime').mockReturnValue(30);

    vp.videojs.trigger('seek', { seekStart: 0, seekEnd: 15 });
    vp.videojs.trigger('seek', { seekStart: 15, seekEnd: 0 });

    expect(window.gtag).toHaveBeenCalledWith('event', 'Seek Start', expect.objectContaining({
      value: 0
    }));
    expect(window.gtag).toHaveBeenCalledWith('event', 'Seek End', expect.objectContaining({
      value: 0
    }));
  });

  it('falls back to rounded currentTime when value is omitted', async () => {
    originalGtag = window.gtag;
    window.gtag = vi.fn();

    const vp = await createPlayer('test-analytics-default-value');
    vi.spyOn(vp.videojs, 'currentTime').mockReturnValue(42.4);

    vp.videojs.trigger('play');

    expect(window.gtag).toHaveBeenCalledWith('event', 'Play', expect.objectContaining({
      value: 42
    }));
  });
});
