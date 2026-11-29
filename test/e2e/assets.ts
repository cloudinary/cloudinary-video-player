// Every live asset the end-to-end tests use, and what it must have (test-plan.md §2).
export const assets = {
  seaTurtle: {
    cloudName: 'demo',
    publicId: 'sea_turtle',
    /** H.264 HLS ladder (avc1.640028), 270p–1080p. */
    hls: 'https://res.cloudinary.com/demo/video/upload/sp_auto/sea_turtle.m3u8',
    /** Its saved poster from the video service (FR-038); the player adds query parameters. */
    savedPoster: 'https://res.cloudinary.com/demo/_applet_/video_service/elements/upload/c2VhX3R1cnRsZQ==/poster',
  },
  /** Two more `demo` videos (progressive MP4 with `f_auto`). */
  dog: { cloudName: 'demo', publicId: 'dog' },
  snowHorses: { cloudName: 'demo', publicId: 'snow_horses' },
  /** The v4 profiles demo: `demo-profile` (colors, jump buttons, `e_reverse`) and a video, in the `prod` cloud. */
  prodSeaTurtle: {
    cloudName: 'prod',
    publicId: 'samples/sea-turtle',
    profile: 'demo-profile',
    profileUrl: 'https://res.cloudinary.com/prod/_applet_/video_service/video_player_profiles/demo-profile.json',
  },
  /**
   * Public test streams from other hosts: Cloudinary has no public sample of these formats (the v4
   * demos had no AES-128 sample, and their live URL answers 404). The owner has not approved them yet.
   */
  thirdParty: {
    /** AES-128 HLS with TS segments, 6 video levels and one audio-only level (JW Player test stream). */
    aes128Hls: 'https://playertest.longtailvideo.com/adaptive/oceans_aes/oceans_aes.m3u8',
    /** Live HLS with TS segments: one 720p level, an audio-only level and one audio track (Unified Streaming demo). */
    liveTsHls: 'https://demo.unified-streaming.com/k8s/live/stable/live.isml/.m3u8',
    /** HLS with TS segments and two audio renditions, "BipBop Audio 1" and "BipBop Audio 2" (Apple; the v4 raw-URL demo). */
    multiAudioHls: 'https://devstreaming-cdn.apple.com/videos/streaming/examples/bipbop_16x9/bipbop_16x9_variant.m3u8',
  },
} as const;
