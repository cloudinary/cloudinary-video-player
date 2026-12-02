import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import videojs from 'video.js';
import { setupCloudinaryMiddleware } from '../../src/plugins/cloudinary/common';

describe('video/auto middleware', () => {
  const src = 'https://res.cloudinary.com/demo/video/upload/f_auto:video/elephants';
  let middleware;
  let next;

  beforeEach(() => {
    const use = vi.spyOn(videojs, 'use').mockImplementation(() => {});
    setupCloudinaryMiddleware();
    middleware = use.mock.calls[0][1]();
    next = vi.fn();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('resolves the source type from the content-type header', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
      headers: new Headers({ 'content-type': 'video/mp4; codecs="avc1"' })
    }));

    await middleware.setSource({ src, type: 'video/auto' }, next);

    expect(next).toHaveBeenCalledTimes(1);
    expect(next).toHaveBeenCalledWith(null, { src, type: 'video/mp4' });
  });

  it('passes the error on when the request fails', async () => {
    const error = new TypeError('Failed to fetch');
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(error));

    await middleware.setSource({ src, type: 'video/auto' }, next);

    expect(next).toHaveBeenCalledTimes(1);
    expect(next).toHaveBeenCalledWith(error);
  });

  it('passes the error on when the response has no content-type', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ headers: new Headers() }));

    await middleware.setSource({ src, type: 'video/auto' }, next);

    expect(next).toHaveBeenCalledTimes(1);
    expect(next.mock.calls[0][0]).toBeInstanceOf(TypeError);
  });
});
