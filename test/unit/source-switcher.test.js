import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import videojs from 'video.js';
import VideoPlayer from '../../src/video-player';
import { PLAYER_EVENT } from '../../src/utils/consts';
import { getResolveVideoElement, extractOptions } from '../../src/video-player.utils';

const VIDEO_SOURCES = [
  { publicId: 'dog', label: 'Dog' },
  { publicId: 'sea_turtle', label: 'Sea turtle' }
];

describe('source switcher', () => {
  let vp;

  beforeEach(async () => {
    document.body.innerHTML = '<div><video id="source-switcher-player" class="video-js" controls></video></div>';
    const elem = getResolveVideoElement('source-switcher-player');
    vp = new VideoPlayer(elem, extractOptions(elem, { cloudinaryConfig: { cloud_name: 'demo' } }));
    await new Promise(resolve => vp.videojs.ready(resolve));
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('hides the button without an error when the source is set outside the Cloudinary plugin', () => {
    const button = vp.videojs.controlBar.getChild('sourceSwitcherButton');
    vp.source('dog', { videoSources: VIDEO_SOURCES });
    expect(button.hasClass('vjs-hidden')).toBe(false);

    // Video.js catches errors thrown by event listeners and logs them
    const logError = vi.spyOn(videojs.log, 'error').mockImplementation(() => {});
    vp.videojs.trigger(PLAYER_EVENT.SOURCE_CHANGED, { to: 'https://example.com/external.mp4' });

    expect(logError).not.toHaveBeenCalled();
    expect(button.hasClass('vjs-hidden')).toBe(true);
  });
});
