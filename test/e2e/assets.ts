// Every live asset the end-to-end tests use, and what it must have (test-plan.md §2).
export const assets = {
  seaTurtle: {
    cloudName: 'demo',
    publicId: 'sea_turtle',
    /** H.264 HLS ladder (avc1.640028), 270p–1080p. */
    hls: 'https://res.cloudinary.com/demo/video/upload/sp_auto/sea_turtle.m3u8',
    /** One HLS media playlist (byte ranges of one TS file, no ladder); the live test serves it without its end tag. */
    hlsMedia: 'https://res.cloudinary.com/demo/video/upload/sea_turtle.m3u8',
    /** Its saved poster from the video service (FR-038); the player adds query parameters. */
    savedPoster: 'https://res.cloudinary.com/demo/_applet_/video_service/elements/upload/c2VhX3R1cnRsZQ==/poster',
  },
  /** Two more `demo` videos (progressive MP4 with `f_auto`). */
  dog: { cloudName: 'demo', publicId: 'dog' },
  snowHorses: { cloudName: 'demo', publicId: 'snow_horses' },
  /** 52.5 s: the `chapters`, `seek-thumbnails`, `ai-highlights-graph` and `ads` presets. */
  elephants: { cloudName: 'demo', publicId: 'elephants' },
  /** The `captions` preset: a VTT file (first cue 0–4.8 s) and an SRT file (first cue 0–3.8 s). */
  outdoors: {
    cloudName: 'demo',
    publicId: 'outdoors',
    vtt: 'https://res.cloudinary.com/demo/raw/upload/outdoors.vtt',
    srt: 'https://res.cloudinary.com/prod/raw/upload/video/examples/big_buck_bunny_trailer_720p.srt',
  },
  /** The `captions` preset: a video with an auto-generated transcript (first word at 12.7 s). */
  prodTranscript: { cloudName: 'prod', publicId: 'video/examples/cld-imagine_1080p' },
  /** The `playlist` preset: a `demo` tag with four videos (the client-side list is on for `demo`). */
  videoRaceTag: { cloudName: 'demo', tag: 'video_race' },
  /** The v4 profiles demo: `demo-profile` (colors, jump buttons, `e_reverse`) and a video, in the `prod` cloud. */
  prodSeaTurtle: {
    cloudName: 'prod',
    publicId: 'samples/sea-turtle',
    profile: 'demo-profile',
    profileUrl: 'https://res.cloudinary.com/prod/_applet_/video_service/video_player_profiles/demo-profile.json',
  },
  /** The `saved-config` preset: a video with a saved configuration (colors, chapters, title) and a saved poster. */
  prodSavedConfig: {
    cloudName: 'prod',
    publicId: 'cloudinary-marketing-video',
    colors: { accent: '#348BCE', base: '#3245BF' },
    configUrl: 'https://res.cloudinary.com/prod/_applet_/video_service/video_player_config/video/upload/Y2xvdWRpbmFyeS1tYXJrZXRpbmctdmlkZW8=.json',
  },
  /**
   * Public test streams from other hosts: Cloudinary has no public sample of these formats (the v4
   * demos had no AES-128 sample). The owner has not approved them yet.
   */
  thirdParty: {
    /** AES-128 HLS with TS segments, 6 video levels and one audio-only level (JW Player test stream). */
    aes128Hls: 'https://playertest.longtailvideo.com/adaptive/oceans_aes/oceans_aes.m3u8',
    /** HLS with TS segments and two audio renditions, "BipBop Audio 1" and "BipBop Audio 2" (Apple; the v4 raw-URL demo). */
    multiAudioHls: 'https://devstreaming-cdn.apple.com/videos/streaming/examples/bipbop_16x9/bipbop_16x9_variant.m3u8',
    /** Google's IMA sample VMAP tag: a pre-roll, a mid-roll at 15 s and a post-roll (the `ads` preset; Google's ad server). */
    imaVmap: 'https://pubads.g.doubleclick.net/gampad/ads?iu=/21775744923/external/vmap_ad_samples&sz=640x480&cust_params=sample_ar%3Dpremidpost&ciu_szs=300x250&gdfp_req=1&ad_rule=1&output=vmap&unviewed_position_start=1&env=vp&cmsid=496&vid=short_onecue&correlator=',
  },
} as const;
