## [4.1.8](https://github.com/cloudinary/cloudinary-video-player/compare/v4.1.7...v4.1.8) (2026-12-20)


### Bug Fixes

* open and link only http(s) urls from player config ([#1154](https://github.com/cloudinary/cloudinary-video-player/issues/1154)) ([fece917](https://github.com/cloudinary/cloudinary-video-player/commit/fece917f814fc4c3c49c9aea8aa8a0f60bc64f9c))
* report the manifest url to analytics for adaptive streaming sources ([#1153](https://github.com/cloudinary/cloudinary-video-player/issues/1153)) ([017ce65](https://github.com/cloudinary/cloudinary-video-player/commit/017ce659f0af6b28be2122552f5e9eda97658399))



## [4.1.7](https://github.com/cloudinary/cloudinary-video-player/compare/v4.1.6...v4.1.7) (2026-12-03)


### Bug Fixes

* raise an error when the auto source type request fails ([#1134](https://github.com/cloudinary/cloudinary-video-player/issues/1134)) ([cbca023](https://github.com/cloudinary/cloudinary-video-player/commit/cbca0236e4a05d35025c21faf70e5dd39d3e91e0))



## [4.1.6](https://github.com/cloudinary/cloudinary-video-player/compare/v4.1.5...v4.1.6) (2026-11-08)


### Bug Fixes

* **adaptive-streaming:** support withCredentials for dash sources ([#1121](https://github.com/cloudinary/cloudinary-video-player/issues/1121)) ([e909463](https://github.com/cloudinary/cloudinary-video-player/commit/e909463aada36afd6afb3ee7b46c9d7eae01a927))
* **ci:** move workflow expressions into env to prevent script injection ([#1075](https://github.com/cloudinary/cloudinary-video-player/issues/1075)) ([4981aa8](https://github.com/cloudinary/cloudinary-video-player/commit/4981aa84d8b7bc1d7ce29c329c94e5021040a0e4))
* **ci:** pin cpina/github-action-push-to-another-repository to a commit SHA ([#1077](https://github.com/cloudinary/cloudinary-video-player/issues/1077)) ([f2e2139](https://github.com/cloudinary/cloudinary-video-player/commit/f2e2139498ec02741ff6ef356198b2513bd3a40b))
* **deps:** update @xmldom/xmldom to 0.8.15 ([#1120](https://github.com/cloudinary/cloudinary-video-player/issues/1120)) ([963ecb1](https://github.com/cloudinary/cloudinary-video-player/commit/963ecb180967bf6953df9104560a15c520effc9a))
* forward extended event payload as trigger hash, not event property ([#1091](https://github.com/cloudinary/cloudinary-video-player/issues/1091)) ([d8873d9](https://github.com/cloudinary/cloudinary-video-player/commit/d8873d95890f4efd4a6b696e630ea19e5f7b5f73)), closes [#1125](https://github.com/cloudinary/cloudinary-video-player/issues/1125)
* **gha:** use slack webhook from secrets storage ([#1090](https://github.com/cloudinary/cloudinary-video-player/issues/1090)) ([ad5e8f2](https://github.com/cloudinary/cloudinary-video-player/commit/ad5e8f208d31be82d7f2c33f630adf14f4f12494))
* guard analytics track() against non-callable window.gtag ([#1092](https://github.com/cloudinary/cloudinary-video-player/issues/1092)) ([8b8262e](https://github.com/cloudinary/cloudinary-video-player/commit/8b8262e3b4dd0022baa2049cb57bb9006eeee56b)), closes [#388711](https://github.com/cloudinary/cloudinary-video-player/issues/388711)
* load credentialed text tracks via blob urls instead of crossorigin ([#1106](https://github.com/cloudinary/cloudinary-video-player/issues/1106)) ([b529827](https://github.com/cloudinary/cloudinary-video-player/commit/b529827b7cca3733b325c3df331717fd785c9ec4)), closes [#1023](https://github.com/cloudinary/cloudinary-video-player/issues/1023)



## [4.1.5](https://github.com/cloudinary/cloudinary-video-player/compare/v4.1.4...v4.1.5) (2026-10-26)


### Bug Fixes

* **VIDEO-21304:** stop pinning HEVC HLS to lowest level on iOS ([#1104](https://github.com/cloudinary/cloudinary-video-player/issues/1104)) ([ca85027](https://github.com/cloudinary/cloudinary-video-player/commit/ca8502785d81ad33eb8892f318eea214a1b050ee))



## [4.1.4](https://github.com/cloudinary/cloudinary-video-player/compare/v4.1.3...v4.1.4) (2026-10-25)


### Bug Fixes

* drop fetch_format from poster and seek-thumbnail transformations ([#1100](https://github.com/cloudinary/cloudinary-video-player/issues/1100)) ([0bcb527](https://github.com/cloudinary/cloudinary-video-player/commit/0bcb52769bcb2cb2750b8e80d76ffc86fa278954))
* respect caller format and allow opting out of f_auto ([#1097](https://github.com/cloudinary/cloudinary-video-player/issues/1097)) ([18f7ca4](https://github.com/cloudinary/cloudinary-video-player/commit/18f7ca43fe69f89d5852c2a4580fb58c0e2bf369))
* **VIDEO-21274, VIDEO-21273:** captions with descriptions + AD button icon ([#1103](https://github.com/cloudinary/cloudinary-video-player/issues/1103)) ([bac77db](https://github.com/cloudinary/cloudinary-video-player/commit/bac77db67bff5da355a061a6a7bc8b05442dec05))



## [4.1.3](https://github.com/cloudinary/cloudinary-video-player/compare/v4.1.2...v4.1.3) (2026-10-01)


### Bug Fixes

* don't undo Video.js source fallback on media error ([#1093](https://github.com/cloudinary/cloudinary-video-player/issues/1093)) ([d3ae070](https://github.com/cloudinary/cloudinary-video-player/commit/d3ae0701c5cc17446f408774aad23eed375f1c06))



## [4.1.2](https://github.com/cloudinary/cloudinary-video-player/compare/v4.1.1...v4.1.2) (2026-09-16)


### Bug Fixes

* **captions:** size cue text by width on portrait players and let the box follow its content ([#1088](https://github.com/cloudinary/cloudinary-video-player/issues/1088)) ([14b10d2](https://github.com/cloudinary/cloudinary-video-player/commit/14b10d2c959c0be8a5a45e08627d72c8432ab6e7))



## [4.1.1](https://github.com/cloudinary/cloudinary-video-player/compare/v4.1.0...v4.1.1) (2026-09-14)


### Bug Fixes

* add missing options for textTracks in schema ([#1085](https://github.com/cloudinary/cloudinary-video-player/issues/1085)) ([bfe0097](https://github.com/cloudinary/cloudinary-video-player/commit/bfe00979cf189f2fb7bb3f7298ee756212251985))
* allow textTracks redefinition on repeated HLS source-set  ([4a0e328](https://github.com/cloudinary/cloudinary-video-player/commit/4a0e32807be5bb81b49090a9d86ec87d46a5fd10))
* remove visualSearch plugin (in-video search) ([#1081](https://github.com/cloudinary/cloudinary-video-player/issues/1081)) ([8f40a37](https://github.com/cloudinary/cloudinary-video-player/commit/8f40a3727fa1b7be83fdf9af407fd1899bd65897))



# [4.1.0](https://github.com/cloudinary/cloudinary-video-player/compare/v4.0.3...v4.1.0) (2026-07-30)


### Bug Fixes

* **ui:** show full playback rate values in the rates menu ([#1074](https://github.com/cloudinary/cloudinary-video-player/issues/1074)) ([521ab11](https://github.com/cloudinary/cloudinary-video-player/commit/521ab112ad55563aaca43a1b558bc3fd65615659))


### Features

* **config:** default preload to metadata ([#1076](https://github.com/cloudinary/cloudinary-video-player/issues/1076)) ([344f535](https://github.com/cloudinary/cloudinary-video-player/commit/344f535a32e6901663d2b3482d8c34ec1ee67b1d))
* **types:** add event, videojs handle, and default export typings ([#1066](https://github.com/cloudinary/cloudinary-video-player/issues/1066)) ([c46375e](https://github.com/cloudinary/cloudinary-video-player/commit/c46375e6f92cc3882813e664aa63d0e1158eb80d))



## [4.0.3](https://github.com/cloudinary/cloudinary-video-player/compare/v4.0.2...v4.0.3) (2026-06-07)


### Bug Fixes

* report hdr source option in internal analytics ([#1053](https://github.com/cloudinary/cloudinary-video-player/issues/1053)) ([4a5b5b1](https://github.com/cloudinary/cloudinary-video-player/commit/4a5b5b1f7274bc079ad85f9c754d96c6645231f0))



## [4.0.2](https://github.com/cloudinary/cloudinary-video-player/compare/v4.0.1...v4.0.2) (2026-05-14)


### Bug Fixes

* handle f_auto extensionless raw-URLs ([#1048](https://github.com/cloudinary/cloudinary-video-player/issues/1048)) ([9e6485a](https://github.com/cloudinary/cloudinary-video-player/commit/9e6485a21cf246ae5dd8d76327204c254cd0e97f))



## [4.0.1](https://github.com/cloudinary/cloudinary-video-player/compare/v4.0.0...v4.0.1) (2026-05-12)


### Bug Fixes

* improve error message display ([#1042](https://github.com/cloudinary/cloudinary-video-player/issues/1042)) ([da1551f](https://github.com/cloudinary/cloudinary-video-player/commit/da1551fbfd35c7c484a153249237e56220d57b4f))
* track lazy bundle analytics ([#1045](https://github.com/cloudinary/cloudinary-video-player/issues/1045)) ([d71ec00](https://github.com/cloudinary/cloudinary-video-player/commit/d71ec00566dc64e752776bcaf7c098031d2d0584))



# [4.0.0](https://github.com/cloudinary/cloudinary-video-player/compare/v3.14.1...v4.0.0) (2026-04-29)


### BREAKING CHANGES

* deliver lazy bundle by default ([2e8540c](https://github.com/cloudinary/cloudinary-video-player/commit/2e8540c67eb5e7dbaba805dd2c60d0471a416a0d))

---

# v3 to v4 Changes - Lazy player by default

This release should be backwards-compatible for most player usages -
typical `cloudinary.videoPlayer(...)` / `cloudinary.player(...)` calls
keep working as-is, and existing CDN `<script>` tags pointing at
`dist/cld-video-player.min.js` will load the same full player.

- Default UMD bundle is now `dist/player.min.js` (~4 KB lazy shell); the full
  ~140 KB player loads on demand. `dist/cld-video-player.min.js` is kept as
  an alias of `dist/player-full.min.js`, so existing CDN `<script>` tags keep
  working unchanged.
- `cloudinary.videoPlayer(...)` still returns synchronously, but the return
  value is now a thenable proxy that buffers calls until the real player
  loads. To keep the v3 sync contract (immediate `VideoPlayer` instance,
  sync `ready`), opt into the full bundle: `import 'cloudinary-video-player/full'`
  on NPM, or `dist/player-full.min.js` (or the existing
  `dist/cld-video-player.min.js` alias) on the CDN.

---

## [3.14.1](https://github.com/cloudinary/cloudinary-video-player/compare/v3.14.0...v3.14.1) (2026-04-26)


### Bug Fixes

* emit a public lib/schema.json ([9fef6e9](https://github.com/cloudinary/cloudinary-video-player/commit/9fef6e9fd93301838fc0ed82fff061d2041b4a70))
* multiple security updates (#1039, #1038)



# [3.14.0](https://github.com/cloudinary/cloudinary-video-player/compare/v3.13.1...v3.14.0) (2026-04-07)


### Bug Fixes

* analytics query-string for better browser cache ([#1024](https://github.com/cloudinary/cloudinary-video-player/issues/1024)) ([bca444f](https://github.com/cloudinary/cloudinary-video-player/commit/bca444fc52c3d0fe174da2bc1342a10172dd72b9))
* apply credentials for native text tracks ([#1023](https://github.com/cloudinary/cloudinary-video-player/issues/1023)) ([fa56287](https://github.com/cloudinary/cloudinary-video-player/commit/fa56287168b0859285c50df19e7b1ba7a9672c17))


### Features

* lazy-loading player ([#1017](https://github.com/cloudinary/cloudinary-video-player/issues/1017)) ([17246c5](https://github.com/cloudinary/cloudinary-video-player/commit/17246c5d045ba37a10463b84bb2f0ceddd05ddfb))



## [3.13.1](https://github.com/cloudinary/cloudinary-video-player/compare/v3.13.0...v3.13.1) (2026-04-02)


### Bug Fixes

* cloudinary config is always undefined ([#1020](https://github.com/cloudinary/cloudinary-video-player/issues/1020)) ([ad18575](https://github.com/cloudinary/cloudinary-video-player/commit/ad18575e4b93ced0575f4b0a21ca317052fe5b18))
* respect poster for html ([#1009](https://github.com/cloudinary/cloudinary-video-player/issues/1009)) ([91951d6](https://github.com/cloudinary/cloudinary-video-player/commit/91951d6b093cdff9f107c2d1aa190d6689413435))



# [3.13.0](https://github.com/cloudinary/cloudinary-video-player/compare/v3.12.1...v3.13.0) (2026-03-30)


### Bug Fixes

* remove charset notations from compiled styles ([#1010](https://github.com/cloudinary/cloudinary-video-player/issues/1010)) ([459f0aa](https://github.com/cloudinary/cloudinary-video-player/commit/459f0aa5b9b4ea8f467dfa8d9fbbfca951ae8a67))
* remove height from default poster ([#1013](https://github.com/cloudinary/cloudinary-video-player/pull/1013))


### Features

* scheduler and rollup lazy-player ([#1003](https://github.com/cloudinary/cloudinary-video-player/issues/1003)) ([9c0d6b2](https://github.com/cloudinary/cloudinary-video-player/commit/9c0d6b258bd1ebc69c58a205377938bb5f964975)), closes [#1004](https://github.com/cloudinary/cloudinary-video-player/issues/1004)



## [3.12.1](https://github.com/cloudinary/cloudinary-video-player/compare/v3.12.0...v3.12.1) (2026-03-16)


### Bug Fixes

* remove aria-live from volumeBar ([#1002](https://github.com/cloudinary/cloudinary-video-player/issues/1002)) ([008220c](https://github.com/cloudinary/cloudinary-video-player/commit/008220cf3a5b55de3819b002c4cba1934292f1f8))



# [3.12.0](https://github.com/cloudinary/cloudinary-video-player/compare/v3.11.0...v3.12.0) (2026-03-12)


### Features

* better error message for 423 (processing) ([#999](https://github.com/cloudinary/cloudinary-video-player/issues/999)) ([92dc982](https://github.com/cloudinary/cloudinary-video-player/commit/92dc982af5a94dd2b43ebf8147573134f242fbdc))



# [3.11.0](https://github.com/cloudinary/cloudinary-video-player/compare/v3.10.0...v3.11.0) (2026-03-09)


### Features

* aspect-ratio & crop configs ([#996](https://github.com/cloudinary/cloudinary-video-player/issues/996)) ([b08315e](https://github.com/cloudinary/cloudinary-video-player/commit/b08315edf1b377ca86dacee34e05ebd6bc7922fb))



# [3.10.0](https://github.com/cloudinary/cloudinary-video-player/compare/v3.9.0...v3.10.0) (2026-02-26)


### Bug Fixes

* menu text-overflow ([#989](https://github.com/cloudinary/cloudinary-video-player/issues/989)) ([8816699](https://github.com/cloudinary/cloudinary-video-player/commit/881669963f50d3a3b91b7c9483b143389204c9c8))


### Features

* agents.md ([#983](https://github.com/cloudinary/cloudinary-video-player/issues/983)) ([eeb88bf](https://github.com/cloudinary/cloudinary-video-player/commit/eeb88bf5fff9cbc4d32e9756216c393cfdd49e03))



# [3.9.0](https://github.com/cloudinary/cloudinary-video-player/compare/v3.8.1...v3.9.0) (2026-02-23)


### Features

* high dynamic-range (HDR) support ([#982](https://github.com/cloudinary/cloudinary-video-player/issues/982)) ([4e9d589](https://github.com/cloudinary/cloudinary-video-player/commit/4e9d5892acdafd95a34041975466490752f11597))



## [3.8.1](https://github.com/cloudinary/cloudinary-video-player/compare/v3.8.0...v3.8.1) (2026-02-22)


### Bug Fixes

* remove dpr from url ([#985](https://github.com/cloudinary/cloudinary-video-player/issues/985)) ([ace2046](https://github.com/cloudinary/cloudinary-video-player/commit/ace2046ad24795d5b7ca39fbb187b8770002f884))



# [3.8.0](https://github.com/cloudinary/cloudinary-video-player/compare/v3.7.2...v3.8.0) (2026-02-22)


### Features

* add responsive breakpoints ([#981](https://github.com/cloudinary/cloudinary-video-player/issues/981)) ([be477e6](https://github.com/cloudinary/cloudinary-video-player/commit/be477e6fe9e9ff76018c6cb07518fab2bd58066c))



## [3.7.2](https://github.com/cloudinary/cloudinary-video-player/compare/v3.7.1...v3.7.2) (2026-01-21)


### Bug Fixes

* poster options ([#974](https://github.com/cloudinary/cloudinary-video-player/issues/974)) ([8ea95a5](https://github.com/cloudinary/cloudinary-video-player/commit/8ea95a5c48d87d035a62620ed613342fd6be7f8d))



## [3.7.1](https://github.com/cloudinary/cloudinary-video-player/compare/v3.7.0...v3.7.1) (2026-01-20)


### Bug Fixes

* release flow ([f29014e](https://github.com/cloudinary/cloudinary-video-player/commit/f29014e41966d2c12d5e91d4ea0e8374f0d1483c))
* set poster-true only if no poster-options provided ([#972](https://github.com/cloudinary/cloudinary-video-player/issues/972)) ([942f6eb](https://github.com/cloudinary/cloudinary-video-player/commit/942f6ebccd404e49398a767d3c8db55a3d043651))



# [3.7.0](https://github.com/cloudinary/cloudinary-video-player/compare/v3.6.5...v3.7.0) (2026-01-20)


### Bug Fixes

* **VIDEO-20608:** add missing events  ([2707888](https://github.com/cloudinary/cloudinary-video-player/commit/270788837a5b5fd5ab3677d65072c2b24468b17f))


### Features

* set poster default to true ([59c52e0](https://github.com/cloudinary/cloudinary-video-player/commit/59c52e097e07e043bbb75f84fe34099c201cb3b8))



## [3.6.5](https://github.com/cloudinary/cloudinary-video-player/compare/v3.6.4...v3.6.5) (2026-01-14)


### Bug Fixes

* **VIDEO-20638:** improved URL and search-queries handling  ([#967](https://github.com/cloudinary/cloudinary-video-player/issues/967)) ([66cfc40](https://github.com/cloudinary/cloudinary-video-player/commit/66cfc405f6aa2d25be3c843dd9a40cffd7b61900))



## [3.6.4](https://github.com/cloudinary/cloudinary-video-player/compare/v3.6.3...v3.6.4) (2026-01-08)


### Bug Fixes

* **VIDEO-20100:** analytics improvements ([#959](https://github.com/cloudinary/cloudinary-video-player/issues/959)) ([e4571d2](https://github.com/cloudinary/cloudinary-video-player/commit/e4571d2597fb17b7bf509e6df04c249f7d1556d9))



## [3.6.3](https://github.com/cloudinary/cloudinary-video-player/compare/v3.6.2...v3.6.3) (2025-12-30)


### Bug Fixes

* changelog generation ([b131f8b](https://github.com/cloudinary/cloudinary-video-player/commit/b131f8b4eefcf5a5840dd3510eccb50c5d8769df))
* conventional-recommended-bump in release workflow ([32ddc03](https://github.com/cloudinary/cloudinary-video-player/commit/32ddc031cd1c69d1a16574d217b04d10f5abc314))
* improve jsDelivr Cache purge ([f5aa239](https://github.com/cloudinary/cloudinary-video-player/commit/f5aa239b377c27562437dedfd0bba40afbf93b7c))


## [3.6.2](https://github.com/cloudinary/cloudinary-video-player/compare/v3.6.1...v3.6.2) (2025-12-15)


### Bug Fixes

* bump min-document from 2.19.0 to 2.19.2 ([b89b7a0](https://github.com/cloudinary/cloudinary-video-player/commit/b89b7a037e2c2332871cb77a3e46dc5a73af278d))

## [3.6.1](https://github.com/cloudinary/cloudinary-video-player/compare/v3.6.0...v3.6.1) (2025-12-11)


### Bug Fixes

* use tag_name for release detection- ([3b7aa8a](https://github.com/cloudinary/cloudinary-video-player/commit/3b7aa8a761405f192170b02fc0264ed388486ea9))

## [3.6.0](https://github.com/cloudinary/cloudinary-video-player/compare/v3.5.2...v3.6.0) (2025-12-10)


### Features

* **VIDEO-20073:** video-specific config ([#920](https://github.com/cloudinary/cloudinary-video-player/issues/920)) ([210a235](https://github.com/cloudinary/cloudinary-video-player/commit/210a2352ad5c890174de10a03f7662b8c70482cf))
* **VIDEO-20110:** video-elements - add support for poster ([#926](https://github.com/cloudinary/cloudinary-video-player/issues/926)) ([2dfb862](https://github.com/cloudinary/cloudinary-video-player/commit/2dfb86246375719eca06680598cd5c2d1faa0f94))


### Bug Fixes

* improved analytics ([620b4a0](https://github.com/cloudinary/cloudinary-video-player/commit/620b4a043f7bb967549613d0682803dbc6d6bfb7))
* update release-please ([1f2c7b7](https://github.com/cloudinary/cloudinary-video-player/commit/1f2c7b7f568b7a6a25f7328b9c86f265a6873c85))

## [3.5.2](https://github.com/cloudinary/cloudinary-video-player/compare/v3.5.1...v3.5.2) (2025-11-06)


### Bug Fixes

* **VIDEO-20122:** Parsing VTT with cue attributes like 'align' & 'line' ([#927](https://github.com/cloudinary/cloudinary-video-player/issues/927)) ([7795bf6](https://github.com/cloudinary/cloudinary-video-player/commit/7795bf6e784f81cf2d824d54d6f9fbd5b82fd602))

## [3.5.1](https://github.com/cloudinary/cloudinary-video-player/compare/v3.5.0...v3.5.1) (2025-10-30)


### Bug Fixes

* add big pause button for mobile browsers ([ba1f966](https://github.com/cloudinary/cloudinary-video-player/commit/ba1f966f22026a6cc38c93bc9a25d3b5fb026bf7))
* **VIDEO-20091:** hide shadow when controlBar is hidden ([#924](https://github.com/cloudinary/cloudinary-video-player/issues/924)) ([12b7166](https://github.com/cloudinary/cloudinary-video-player/commit/12b71669b72ce16438254214cde09c848448d01c))

## [3.5.0](https://github.com/cloudinary/cloudinary-video-player/compare/v3.4.2...v3.5.0) (2025-10-21)


### Features

* **VIDEO-20042:** image to video (resourceType: 'image') ([#916](https://github.com/cloudinary/cloudinary-video-player/issues/916)) ([68abf29](https://github.com/cloudinary/cloudinary-video-player/commit/68abf29d6b545681112cbbfcfa1a8cc92e6a23e9))


### Bug Fixes

* internal analytics ([#917](https://github.com/cloudinary/cloudinary-video-player/issues/917)) ([83e36cc](https://github.com/cloudinary/cloudinary-video-player/commit/83e36ccc9488512b7b30db44ae73fe347c5d53e9))

## [3.4.2](https://github.com/cloudinary/cloudinary-video-player/compare/v3.4.1...v3.4.2) (2025-09-17)


### Bug Fixes

* retry on hls not using withCredentials ([#912](https://github.com/cloudinary/cloudinary-video-player/issues/912)) ([9cb213c](https://github.com/cloudinary/cloudinary-video-player/commit/9cb213ca98e555191bd7f9848ef06f77e0bff644))
* **VIDEO-19962:** base64 encode public id for video metadata ([#906](https://github.com/cloudinary/cloudinary-video-player/issues/906)) ([bbae229](https://github.com/cloudinary/cloudinary-video-player/commit/bbae2291a684bd15ee077b1196d8cca531d0e18b))

## [3.4.1](https://github.com/cloudinary/cloudinary-video-player/compare/v3.4.0...v3.4.1) (2025-09-03)


### Bug Fixes

* remove text tracks notifications ([#910](https://github.com/cloudinary/cloudinary-video-player/issues/910)) ([ae94a3b](https://github.com/cloudinary/cloudinary-video-player/commit/ae94a3bb90b45339381c6f47c41f2339426ea40d))
* source switcher on mobile, tap ([#908](https://github.com/cloudinary/cloudinary-video-player/issues/908)) ([91e4b2a](https://github.com/cloudinary/cloudinary-video-player/commit/91e4b2adedfe853dfbe9b7b39cd5b5bf7c775c10))
* **VIDEO-20021:** subtitles defined in HLS manifest ([#909](https://github.com/cloudinary/cloudinary-video-player/issues/909)) ([b7b8ec9](https://github.com/cloudinary/cloudinary-video-player/commit/b7b8ec9cee048b0a13e730a436586a617beffe47))

## [3.4.0](https://github.com/cloudinary/cloudinary-video-player/compare/v3.3.0...v3.4.0) (2025-09-02)


### Features

* source switcher ([#904](https://github.com/cloudinary/cloudinary-video-player/issues/904)) ([c77e1f8](https://github.com/cloudinary/cloudinary-video-player/commit/c77e1f8e3ee43d7c18dc7ecbaf27ad0f76a62987))


### Bug Fixes

* remove text tracks fallback ([#905](https://github.com/cloudinary/cloudinary-video-player/issues/905)) ([755e72b](https://github.com/cloudinary/cloudinary-video-player/commit/755e72b4ade15d24f4012737e74c55c25464a8a7))

## [3.3.0](https://github.com/cloudinary/cloudinary-video-player/compare/v3.2.1...v3.3.0) (2025-08-21)


### Features

* subtitles on demand ([#898](https://github.com/cloudinary/cloudinary-video-player/issues/898)) ([e674123](https://github.com/cloudinary/cloudinary-video-player/commit/e67412393a41970001132ec827c0b25d7f772ce3))


### Bug Fixes

* **VIDEO-19984:** withCredentials support for new hls package ([#903](https://github.com/cloudinary/cloudinary-video-player/issues/903)) ([6a7419e](https://github.com/cloudinary/cloudinary-video-player/commit/6a7419ead2c7fa1b84dc1ecc4a9fc311f4054bca))

## [3.2.1](https://github.com/cloudinary/cloudinary-video-player/compare/v3.2.0...v3.2.1) (2025-08-12)


### Bug Fixes

* filename generated for download button ([#900](https://github.com/cloudinary/cloudinary-video-player/issues/900)) ([a8d0347](https://github.com/cloudinary/cloudinary-video-player/commit/a8d0347783b48e352529edbdf5a066d9e8f8aa41))

## [3.2.0](https://github.com/cloudinary/cloudinary-video-player/compare/v3.1.1...v3.2.0) (2025-08-11)


### Features

* chapters/transcription template urls (applets) ([#888](https://github.com/cloudinary/cloudinary-video-player/issues/888)) ([cf63bf5](https://github.com/cloudinary/cloudinary-video-player/commit/cf63bf56610515fdcf2cd0f890dca99fc1053301))
* schema json exported in build files ([#891](https://github.com/cloudinary/cloudinary-video-player/issues/891)) ([d7526b8](https://github.com/cloudinary/cloudinary-video-player/commit/d7526b8c238ad3f4fcda4a442cf3793ce5e35d30))
* **VIDEO-19871:** control-bar download button ([#893](https://github.com/cloudinary/cloudinary-video-player/issues/893)) ([d088057](https://github.com/cloudinary/cloudinary-video-player/commit/d08805780e7b111f9edb47398bc7ce5404e65820))


### Bug Fixes

* **VIDEO-19824:** errors for missing source-maps ([#897](https://github.com/cloudinary/cloudinary-video-player/issues/897)) ([5079ae2](https://github.com/cloudinary/cloudinary-video-player/commit/5079ae2bbea1be2fa2a594f9973e170a1b9723e3))

## [3.1.1](https://github.com/cloudinary/cloudinary-video-player/compare/v3.1.0...v3.1.1) (2025-07-21)


### Bug Fixes

* merge profile config with source config ([#887](https://github.com/cloudinary/cloudinary-video-player/issues/887)) ([05a6fe4](https://github.com/cloudinary/cloudinary-video-player/commit/05a6fe48be8edade4cfdbe0f06442b8bf7268900))

## [3.1.0](https://github.com/cloudinary/cloudinary-video-player/compare/v3.0.5...v3.1.0) (2025-07-14)


### Features

* fetch auto title & description ([#882](https://github.com/cloudinary/cloudinary-video-player/issues/882)) ([6769344](https://github.com/cloudinary/cloudinary-video-player/commit/6769344668a54686b4414a713d9f09381eec0f54))


### Bug Fixes

* font-face configuration ([#886](https://github.com/cloudinary/cloudinary-video-player/issues/886)) ([9d8e1ac](https://github.com/cloudinary/cloudinary-video-player/commit/9d8e1ac04086de6c48a17278bef5dbbcb399ae2a))

## [3.0.5](https://github.com/cloudinary/cloudinary-video-player/compare/v3.0.4...v3.0.5) (2025-07-03)


### Bug Fixes

* secure_distribution not passed correctly when fetching profiles ([#883](https://github.com/cloudinary/cloudinary-video-player/issues/883)) ([0a61e34](https://github.com/cloudinary/cloudinary-video-player/commit/0a61e343eae02ade42a76c5e9cc273694430f0f2))

## [3.0.4](https://github.com/cloudinary/cloudinary-video-player/compare/v3.0.3...v3.0.4) (2025-07-01)


### Bug Fixes

* errors display when using HLS ([#880](https://github.com/cloudinary/cloudinary-video-player/issues/880)) ([ab7db75](https://github.com/cloudinary/cloudinary-video-player/commit/ab7db75f9e4ab84234a6dda57af1f08688edc70d))

## [3.0.3](https://github.com/cloudinary/cloudinary-video-player/compare/v3.0.2...v3.0.3) (2025-06-30)


### Bug Fixes

* internal analytics ([#878](https://github.com/cloudinary/cloudinary-video-player/issues/878)) ([0cbf5e7](https://github.com/cloudinary/cloudinary-video-player/commit/0cbf5e7527ed995109026691f94b1bc5e34ebd44))

## [3.0.2](https://github.com/cloudinary/cloudinary-video-player/compare/v3.0.1...v3.0.2) (2025-06-22)


### Bug Fixes

* multi-audio tracks ([#874](https://github.com/cloudinary/cloudinary-video-player/issues/874)) ([d8b20b4](https://github.com/cloudinary/cloudinary-video-player/commit/d8b20b4018c8ead75991c86d6411786750f2f8ce))

## [3.0.1](https://github.com/cloudinary/cloudinary-video-player/compare/v3.0.0...v3.0.1) (2025-06-09)


### Bug Fixes

* cld errors return videojs errors ([#872](https://github.com/cloudinary/cloudinary-video-player/issues/872)) ([c3f6413](https://github.com/cloudinary/cloudinary-video-player/commit/c3f6413688fd5f84b46c8a626536ea674bf1b202))
* make sure we have source on cldsourcechanged ([#871](https://github.com/cloudinary/cloudinary-video-player/issues/871)) ([dd71bfe](https://github.com/cloudinary/cloudinary-video-player/commit/dd71bfe80d9daf0af82daaccf8af074eb8061069))

## [3.0.0](https://github.com/cloudinary/cloudinary-video-player/compare/v2.6.0...v3.0.0) (2025-06-05)


### ⚠ BREAKING CHANGES

* remove light version

### Features

* adaptive-streaming startegies ([847f649](https://github.com/cloudinary/cloudinary-video-player/commit/847f64997b6c8527858e16c45f718fcf9da2ff46))
* enable player-source config inheritance ([847f649](https://github.com/cloudinary/cloudinary-video-player/commit/847f64997b6c8527858e16c45f718fcf9da2ff46))
* hdr support for HLS streams ([847f649](https://github.com/cloudinary/cloudinary-video-player/commit/847f64997b6c8527858e16c45f718fcf9da2ff46))
* new lazy-loaded ABR engine ([#867](https://github.com/cloudinary/cloudinary-video-player/issues/867)) ([847f649](https://github.com/cloudinary/cloudinary-video-player/commit/847f64997b6c8527858e16c45f718fcf9da2ff46))

## [2.6.0](https://github.com/cloudinary/cloudinary-video-player/compare/v2.5.0...v2.6.0) (2025-05-14)


### Features

* bump video player profile package ([#860](https://github.com/cloudinary/cloudinary-video-player/issues/860)) ([fc63d32](https://github.com/cloudinary/cloudinary-video-player/commit/fc63d32970762dc39e26587010b727b52645e6ea))
* live streams analytics ([#862](https://github.com/cloudinary/cloudinary-video-player/issues/862)) ([bcb3eca](https://github.com/cloudinary/cloudinary-video-player/commit/bcb3eca45abeb4878a002c518e634609e69a5cb1))


### Bug Fixes

* add visual-search to /all bundle ([96ac989](https://github.com/cloudinary/cloudinary-video-player/commit/96ac9898899ccfb302c51787402544b35ca79117))

## [2.5.0](https://github.com/cloudinary/cloudinary-video-player/compare/v2.4.1...v2.5.0) (2025-04-29)


### Features

* migrate analytics plugin to GA4 ([#857](https://github.com/cloudinary/cloudinary-video-player/issues/857)) ([58cf3a7](https://github.com/cloudinary/cloudinary-video-player/commit/58cf3a7f14ab9cbf4bc1b44035fe956482ffd230))

## [2.4.1](https://github.com/cloudinary/cloudinary-video-player/compare/v2.4.0...v2.4.1) (2025-04-20)


### Bug Fixes

* update quality selector check icon ([#853](https://github.com/cloudinary/cloudinary-video-player/issues/853)) ([935e1ae](https://github.com/cloudinary/cloudinary-video-player/commit/935e1aeaf8fed73929586f6bc8cf09430f9e8f1f))

## [2.4.0](https://github.com/cloudinary/cloudinary-video-player/compare/v2.3.5...v2.4.0) (2025-04-07)


### Features

* visual search plugin ([#841](https://github.com/cloudinary/cloudinary-video-player/issues/841)) ([55d5001](https://github.com/cloudinary/cloudinary-video-player/commit/55d5001218c066aebcb3b3b3c515ca847a006af8))

## [2.3.5](https://github.com/cloudinary/cloudinary-video-player/compare/v2.3.4...v2.3.5) (2025-03-30)


### Bug Fixes

* controlbar shadow when controls: false ([#830](https://github.com/cloudinary/cloudinary-video-player/issues/830)) ([8f88dd6](https://github.com/cloudinary/cloudinary-video-player/commit/8f88dd639919c7a3c2701ce0b6c2af0a2076ec9b))
* improve example pages, remove duplicates ([#831](https://github.com/cloudinary/cloudinary-video-player/issues/831)) ([4d4fc3b](https://github.com/cloudinary/cloudinary-video-player/commit/4d4fc3be5d96bfcbe06605f3b9a1d3cbd79fc751))
* improve focus accent ([aa0b798](https://github.com/cloudinary/cloudinary-video-player/commit/aa0b79834423fb68a9d00e86ae14077df88f7f9c))
* private video poster image ([#833](https://github.com/cloudinary/cloudinary-video-player/issues/833)) ([aa0b798](https://github.com/cloudinary/cloudinary-video-player/commit/aa0b79834423fb68a9d00e86ae14077df88f7f9c))
* private video poster image ([#836](https://github.com/cloudinary/cloudinary-video-player/issues/836)) ([d51ffd8](https://github.com/cloudinary/cloudinary-video-player/commit/d51ffd8423b179401c6b1aba7f34bde49ae808f8))

## [2.3.4](https://github.com/cloudinary/cloudinary-video-player/compare/v2.3.3...v2.3.4) (2025-03-13)


### Bug Fixes

* add live stream error screen & auto refresh ([#819](https://github.com/cloudinary/cloudinary-video-player/issues/819)) ([9fc9f7a](https://github.com/cloudinary/cloudinary-video-player/commit/9fc9f7a5251529203e5b8ecbd0e88d61b6110578))
* default config merge with user config ([#827](https://github.com/cloudinary/cloudinary-video-player/issues/827)) ([19da7aa](https://github.com/cloudinary/cloudinary-video-player/commit/19da7aa26c708689030455dbdd38dbd9514e0849))
* live stream captions display ([#826](https://github.com/cloudinary/cloudinary-video-player/issues/826)) ([0b72dbb](https://github.com/cloudinary/cloudinary-video-player/commit/0b72dbb77542bd59a095184e24d6b462efae66c1))

## [2.3.3](https://github.com/cloudinary/cloudinary-video-player/compare/v2.3.2...v2.3.3) (2025-02-16)


### Bug Fixes

* Contrast (Minimum) (WCAG SC 1.4.3) ([#817](https://github.com/cloudinary/cloudinary-video-player/issues/817)) ([97e36f5](https://github.com/cloudinary/cloudinary-video-player/commit/97e36f5234bf71f5b16162eae00dcc1adcf1928b))
* Focus Visible (WCAG 2.4.7) ([#814](https://github.com/cloudinary/cloudinary-video-player/issues/814)) ([229fdfb](https://github.com/cloudinary/cloudinary-video-player/commit/229fdfb7eadbeaff9d294d714a46123c7c238082))
* Non-text contrast (WCAG 1.4.11) ([#816](https://github.com/cloudinary/cloudinary-video-player/issues/816)) ([d78b672](https://github.com/cloudinary/cloudinary-video-player/commit/d78b67286657ac05b2bd0025c6fe7d92b45e6080))

## [2.3.2](https://github.com/cloudinary/cloudinary-video-player/compare/v2.3.1...v2.3.2) (2025-01-30)


### Bug Fixes

* add live streaming profile ([#803](https://github.com/cloudinary/cloudinary-video-player/issues/803)) ([110e11a](https://github.com/cloudinary/cloudinary-video-player/commit/110e11a2a27d18af9caa7c5701ef91ca866588f1))

## [2.3.1](https://github.com/cloudinary/cloudinary-video-player/compare/v2.3.1-edge.2...v2.3.1) (2025-01-29)


### Bug Fixes

* error with f_auto AV1 ([#799](https://github.com/cloudinary/cloudinary-video-player/issues/799)) ([b172e18](https://github.com/cloudinary/cloudinary-video-player/commit/b172e18e1af802d6de0898354a0abb90c0ad087a))
* seek-thumbs vtt is being called without credentials ([#794](https://github.com/cloudinary/cloudinary-video-player/issues/794)) ([b82d143](https://github.com/cloudinary/cloudinary-video-player/commit/b82d14345c8939dded35cda4a666c48002e83a67))


### Miscellaneous Chores

* improve release flow ([13d31be](https://github.com/cloudinary/cloudinary-video-player/commit/13d31be833a1cc12b6f9b45ab2eb67bb114ae2a8))


## [2.3.0](https://github.com/cloudinary/cloudinary-video-player/compare/v2.2.0...v2.3.0) (2025-01-07)


### Features

* support srt subtitle format ([#743](https://github.com/cloudinary/cloudinary-video-player/issues/743)) ([e0e803e](https://github.com/cloudinary/cloudinary-video-player/commit/e0e803e22442b6f69386691dd750b7be09ffd36b))
* light esm build ([#765](https://github.com/cloudinary/cloudinary-video-player/issues/765))


### Bug Fixes

* update dependencies ([#746](https://github.com/cloudinary/cloudinary-video-player/issues/746))


## [2.2.0](https://github.com/cloudinary/cloudinary-video-player/compare/v2.1.2...v2.2.0) (2024-12-09)


### Features

* allow fetching transcript from url ([#737](https://github.com/cloudinary/cloudinary-video-player/issues/737)) ([62b2f52](https://github.com/cloudinary/cloudinary-video-player/commit/62b2f5279c748fc654c8d2087b6fa5655d58e6a7))
* auto-fetch transcripts from language ([#741](https://github.com/cloudinary/cloudinary-video-player/issues/741)) ([62b2f52](https://github.com/cloudinary/cloudinary-video-player/commit/62b2f5279c748fc654c8d2087b6fa5655d58e6a7))
* support srt subtitle format ([#743](https://github.com/cloudinary/cloudinary-video-player/issues/743)) ([4b69cc0](https://github.com/cloudinary/cloudinary-video-player/commit/4b69cc072becbcc1ee9de0200997846dad8e82ca))
* support srt subtitle format ([#743](https://github.com/cloudinary/cloudinary-video-player/issues/743)) ([62b2f52](https://github.com/cloudinary/cloudinary-video-player/commit/62b2f5279c748fc654c8d2087b6fa5655d58e6a7))
* support srt subtitle format ([#743](https://github.com/cloudinary/cloudinary-video-player/issues/743)) ([a0a2598](https://github.com/cloudinary/cloudinary-video-player/commit/a0a2598b81c12621663c18c73aa18acc7ae93e0e))


### Bug Fixes

* programatic text-tracks in Safari ([#747](https://github.com/cloudinary/cloudinary-video-player/issues/747)) ([62b2f52](https://github.com/cloudinary/cloudinary-video-player/commit/62b2f5279c748fc654c8d2087b6fa5655d58e6a7))
* videojs 8 deprecation warning for videojs.bind ([#744](https://github.com/cloudinary/cloudinary-video-player/issues/744)) ([62b2f52](https://github.com/cloudinary/cloudinary-video-player/commit/62b2f5279c748fc654c8d2087b6fa5655d58e6a7))

## [2.1.1](https://github.com/cloudinary/cloudinary-video-player/compare/v2.1.0...v2.1.1) (2024-11-05)

### Features

* add internal analytics about new method & profiles ([#699](https://github.com/cloudinary/cloudinary-video-player/issues/699)) ([a1c8c1e](https://github.com/cloudinary/cloudinary-video-player/commit/a1c8c1eb4ffd8362ce4cc7ab5ed47276cc5651ee))
* add url template for video player profiles ([#696](https://github.com/cloudinary/cloudinary-video-player/issues/696)) ([d60cb4f](https://github.com/cloudinary/cloudinary-video-player/commit/d60cb4f4fc9d8b0ff2a6f0e21621c6c84063c898))

### Bug Fixes

* use cld player profiles package for default profiles ([#701](https://github.com/cloudinary/cloudinary-video-player/issues/701)) ([1083b94](https://github.com/cloudinary/cloudinary-video-player/commit/1083b94ac96f4e075d8d820a894703eb644bec7a))

## [2.1.0](https://github.com/cloudinary/cloudinary-video-player/compare/v2.0.5...v2.1.0) (2024-08-21)


### Features

* custom data video analytics param ([2aba293](https://github.com/cloudinary/cloudinary-video-player/commit/2aba293436035f2fedfcb51c3063913f1261d564))
* new 'player' method with support async loading & profiles ([2aba293](https://github.com/cloudinary/cloudinary-video-player/commit/2aba293436035f2fedfcb51c3063913f1261d564))


### Bug Fixes

* update dependencies ([#688](https://github.com/cloudinary/cloudinary-video-player/issues/688)) ([2aba293](https://github.com/cloudinary/cloudinary-video-player/commit/2aba293436035f2fedfcb51c3063913f1261d564))

## [2.0.5](https://github.com/cloudinary/cloudinary-video-player/compare/v2.0.4...v2.0.5) (2024-07-15)


### Bug Fixes

* chapters innerHTML to innerText ([#671](https://github.com/cloudinary/cloudinary-video-player/issues/671)) ([d9b6251](https://github.com/cloudinary/cloudinary-video-player/commit/d9b62513c7abe9eba3458c5193f178ebc6250543))
* custom profile docs example ([#673](https://github.com/cloudinary/cloudinary-video-player/issues/673)) ([d9b6251](https://github.com/cloudinary/cloudinary-video-player/commit/d9b62513c7abe9eba3458c5193f178ebc6250543))
* remove IE polyfill ([#665](https://github.com/cloudinary/cloudinary-video-player/issues/665)) ([d9b6251](https://github.com/cloudinary/cloudinary-video-player/commit/d9b62513c7abe9eba3458c5193f178ebc6250543))
* use videojs events & re-trigger to analytics package with custom… ([#639](https://github.com/cloudinary/cloudinary-video-player/issues/639)) ([d9b6251](https://github.com/cloudinary/cloudinary-video-player/commit/d9b62513c7abe9eba3458c5193f178ebc6250543))

## [2.0.4](https://github.com/cloudinary/cloudinary-video-player/compare/v2.0.3...v2.0.4) (2024-06-17)


### Bug Fixes

* use videojs events & re-trigger to analytics package with custom events ([ac69bbb](https://github.com/cloudinary/cloudinary-video-player/commit/ac69bbb37bbb28b432d57648f4c4774b1d5e8029))

## [2.0.3](https://github.com/cloudinary/cloudinary-video-player/compare/v2.0.2...v2.0.3) (2024-06-10)


### Bug Fixes

* bump video analytics, trigger analytics event only once ([#637](https://github.com/cloudinary/cloudinary-video-player/issues/637))
* handle live streams ([#641](https://github.com/cloudinary/cloudinary-video-player/issues/641))
* prevent undefined error when seek-thumbnails are unavailable ([#635](https://github.com/cloudinary/cloudinary-video-player/issues/635))
* text track with no src should fall-back to transcript ([#640](https://github.com/cloudinary/cloudinary-video-player/issues/640))

## [2.0.2](https://github.com/cloudinary/cloudinary-video-player/compare/v2.0.1...v2.0.2) (2024-05-09)


### Bug Fixes

* ESM chunk styles ([#629](https://github.com/cloudinary/cloudinary-video-player/issues/629)) ([323492f](https://github.com/cloudinary/cloudinary-video-player/commit/323492fbcf6f0e62f40f49fbb7790794e775b98a))
* webpack chunk loading global ([#625](https://github.com/cloudinary/cloudinary-video-player/issues/625)) ([323492f](https://github.com/cloudinary/cloudinary-video-player/commit/323492fbcf6f0e62f40f49fbb7790794e775b98a))

## [2.0.1](https://github.com/cloudinary/cloudinary-video-player/compare/v2.0.0...v2.0.1) (2024-04-16)


### Bug Fixes

* undeprecate Cloudinary.new() (ONCALL-3380) ([#619](https://github.com/cloudinary/cloudinary-video-player/issues/619)) ([174ee48](https://github.com/cloudinary/cloudinary-video-player/commit/174ee4894b5f9395f4d20f048869784bda8f2197))

## [2.0.0](https://github.com/cloudinary/cloudinary-video-player/compare/v1.11.1...v2.0.0) (2024-04-14)

### ⚠ BREAKING CHANGES

* player core is the default ES export

### Bug Fixes

* esm example pages (ME-16168) ([#613](https://github.com/cloudinary/cloudinary-video-player/issues/613)) ([cca439b](https://github.com/cloudinary/cloudinary-video-player/commit/cca439b838aab56a3f13264db6b1188cf5000ef8))
* withCredentials (ME-16117) ([#607](https://github.com/cloudinary/cloudinary-video-player/issues/607)) ([cca439b](https://github.com/cloudinary/cloudinary-video-player/commit/cca439b838aab56a3f13264db6b1188cf5000ef8))


### Performance Improvements

* cleanup codec logic ([#590](https://github.com/cloudinary/cloudinary-video-player/issues/590)) ([cca439b](https://github.com/cloudinary/cloudinary-video-player/commit/cca439b838aab56a3f13264db6b1188cf5000ef8))
* debug mode & lazy validators (ME-15925) ([#606](https://github.com/cloudinary/cloudinary-video-player/issues/606)) ([cca439b](https://github.com/cloudinary/cloudinary-video-player/commit/cca439b838aab56a3f13264db6b1188cf5000ef8))
* default export to be base videoPlayer ([cca439b](https://github.com/cloudinary/cloudinary-video-player/commit/cca439b838aab56a3f13264db6b1188cf5000ef8))
* update dependencies ([#594](https://github.com/cloudinary/cloudinary-video-player/issues/594)) ([cca439b](https://github.com/cloudinary/cloudinary-video-player/commit/cca439b838aab56a3f13264db6b1188cf5000ef8))
* utils refactor & cleanup ([#595](https://github.com/cloudinary/cloudinary-video-player/issues/595)) ([cca439b](https://github.com/cloudinary/cloudinary-video-player/commit/cca439b838aab56a3f13264db6b1188cf5000ef8))


## [1.11.1](https://github.com/cloudinary/cloudinary-video-player/compare/v1.11.0...v1.11.1) (2024-03-19)

### Bug Fixes

* styled subtitles browser compatibility ([#576](https://github.com/cloudinary/cloudinary-video-player/issues/576)) ([efbee25](https://github.com/cloudinary/cloudinary-video-player/commit/efbee2593b00e34e5dac883593ab2f4ff56e1b28))

## [1.11.0](https://github.com/cloudinary/cloudinary-video-player/compare/v1.10.6...v1.11.0) (2024-03-17)


### Features

* kareoke style subtitles ([#563](https://github.com/cloudinary/cloudinary-video-player/issues/563)) ([a6da706](https://github.com/cloudinary/cloudinary-video-player/commit/a6da7060ce798cd55d2162d172c68369f60bb929))


### Bug Fixes

* allowUsageReport ([#569](https://github.com/cloudinary/cloudinary-video-player/issues/569)) ([a6da706](https://github.com/cloudinary/cloudinary-video-player/commit/a6da7060ce798cd55d2162d172c68369f60bb929))
* av1 support ([#557](https://github.com/cloudinary/cloudinary-video-player/issues/557)) ([a6da706](https://github.com/cloudinary/cloudinary-video-player/commit/a6da7060ce798cd55d2162d172c68369f60bb929))
* mimetypes ([#572](https://github.com/cloudinary/cloudinary-video-player/issues/572)) ([a6da706](https://github.com/cloudinary/cloudinary-video-player/commit/a6da7060ce798cd55d2162d172c68369f60bb929))
* poster image for raw URLs ([#573](https://github.com/cloudinary/cloudinary-video-player/issues/573)) ([a6da706](https://github.com/cloudinary/cloudinary-video-player/commit/a6da7060ce798cd55d2162d172c68369f60bb929))
* types definitions ([#565](https://github.com/cloudinary/cloudinary-video-player/issues/565)) ([a6da706](https://github.com/cloudinary/cloudinary-video-player/commit/a6da7060ce798cd55d2162d172c68369f60bb929))

## [1.10.6](https://github.com/cloudinary/cloudinary-video-player/compare/1.10.5...v1.10.6) (2024-02-13)

### Bug Fixes

* playlist by tag ([#550](https://github.com/cloudinary/cloudinary-video-player/issues/550)) ([519e737](https://github.com/cloudinary/cloudinary-video-player/commit/519e737409b6e546fabc737524ad3576a9595155))
* Improved example pages with Netlify previews ([24763da](https://github.com/cloudinary/cloudinary-video-player/commit/24763dac23bbab337723412897394b2c85fcc281))
* video profiles ([#539](https://github.com/cloudinary/cloudinary-video-player/issues/539)) ([0e99c27](https://github.com/cloudinary/cloudinary-video-player/commit/0e99c27d41ed3d6667d939f6f75fedb3f04e4faf))
* allow Dash ABR on Safari ([#532](https://github.com/cloudinary/cloudinary-video-player/issues/532)) ([cbf80f4](https://github.com/cloudinary/cloudinary-video-player/commit/cbf80f40f106ec3776a10861fb0e062151407491))
* chapters in Safari ([#531](https://github.com/cloudinary/cloudinary-video-player/issues/531)) ([3d77f27](https://github.com/cloudinary/cloudinary-video-player/commit/3d77f27b9bbba8fccd73058be1afeb59455e4039))
* raw URLs from CORs restricted origin ([3b1baed](https://github.com/cloudinary/cloudinary-video-player/commit/3b1baed537172848bbd47cc05cf27655970e5da5))
* picture in picture toggle ([#522](https://github.com/cloudinary/cloudinary-video-player/issues/522)) ([8c271cc](https://github.com/cloudinary/cloudinary-video-player/commit/8c271cc276ca0c79a87d9c845417311923148d98))
* handle styled textTracks usage monitoring ([bcf3cd0](https://github.com/cloudinary/cloudinary-video-player/commit/bcf3cd0d1de61fd6a03cc53c93a38bdabf0016b2))

### Performance Improvements

* Bump VideoJS to 8.10.0 ([3a9fb8](https://github.com/cloudinary/cloudinary-video-player/commit/3a9fb87902c8855a10ec9b1cf7aa672c38dce96d))
* lazy load chapters plugin ([#536](https://github.com/cloudinary/cloudinary-video-player/issues/536)) ([225029b](https://github.com/cloudinary/cloudinary-video-player/commit/225029b9c4d6058d69aaca0d69f40de6e6f2e03e))
* lazy load ads plugin ([#535](https://github.com/cloudinary/cloudinary-video-player/issues/535)) ([981804d](https://github.com/cloudinary/cloudinary-video-player/commit/981804dae2d8939f3edef3fa512ce8398edfc8d2))
* lazy load interaction-areas plugin ([03ec928](https://github.com/cloudinary/cloudinary-video-player/commit/03ec9289633acfece815e912d6f0753754786e0d))
* lazy load shoppable plugin ([#519](https://github.com/cloudinary/cloudinary-video-player/pull/519))
* lazy loaded recommendation component ([cde7922](https://github.com/cloudinary/cloudinary-video-player/commit/cde7922e37694ab944912abbf3c2f0ef1e8ff8f6))
* lazy-loaded playlists ([9f89ab3](https://github.com/cloudinary/cloudinary-video-player/commit/9f89ab336420ed470646ff009ff3a1631c6578c8))

## [1.10.5](https://github.com/cloudinary/cloudinary-video-player/compare/1.10.4...v1.10.5) (2024-01-03)

### Bug Fixes

* GA deploy workflows ([#507](https://github.com/cloudinary/cloudinary-video-player/issues/507)) ([5f2dd5a](https://github.com/cloudinary/cloudinary-video-player/commit/5f2dd5ae3b320e0350adf8f6c0c38be92ac16839))


## 1.10.4 / 2023-12-19

* feat: styled text tracks (subtitles & captions)
* fix: caching of auto chapters VTT files


1.10.3 / 2023-12-17
==================

* fix: styled-subtitles to use x/y box


1.10.2 / 2023-11-05
==================

* fix: ES build default export
* Scrollable subtitles - popup menus
* feat: f_auto by default


1.10.1 / 2023-10-24
==================

- Update cld analytics package


1.10.0 / 2023-10-18
==================

* feat: Chapters plugin
* fix cld analytics to be called on cld video event changed


1.9.18 / 2023-10-08
==================

fix: custom logo
fix: yarn to npm


1.9.17 / 2023-10-05
==================

- fix: duplicate requests for video summarization and thumbnails info
- fix: init event -> source change event
- feat: Light theme logo changed from blue to black
- chore: Update VideoJS to 8.5.2
- feat: Update cloudinary video analytics package & send custom props about video player type
- refactor: ai-highlights-graph filename
- Replace `yarn` with `npm`


1.9.16 / 2023-09-12
==================

* Video player face-lift - redesigned themes, icons, volume-bar.


1.9.15 / 2023-08-30
==================

* Support camelCase cloud config (i.e. cloudName)
* Use cloudinary-video-analytics
* Collect video player usage


1.9.14 / 2023-08-16
==================

* fix: poster image black-bars
* Add AI highlights graph (histogram) plugin


1.9.13 / 2023-08-13
==================

* Upgrade VideoJS to v8
* Update videojs-vr
* Fix: seek-thumbnails error with raw-urls
* Fix: components example page post videojs `extend` deprecation


1.9.12 / 2023-07-26
==================

* Fix: subtitles & captions keyboard accessibility
* Refactored ads plugin  (advertising module)


1.9.11 / 2023-07-16
==================

* Add files & types to package.json
* Turn seek-thumbnail on by default
* Fix: seek-thumbnail compatibility with other plugins


1.9.10 / 2023-06-18
==================

- Fix: Source syntax issue
- Fix: Shoppable Video - product carousel overlay display error
- Add aria-label to logo link


1.9.9 / 2023-03-27
==================

- Video Player Accessibility issue (empty elements in DOM)


1.9.8 / 2023-03-13
==================

- Make Cloudinary analytics opt-out
- Send video duration to via Cloudinary analytics


1.9.7 / 2023-02-26
==================

- Update VideoJS to v7.21.2
- Makes tree-shaking optional
- Export chunks to files instead of sub-folders


1.9.6 / 2023-02-26
==================


1.9.5 / 2023-01-15
==================

Fixes
-----------
- CLD analytics events (#362)

Changes
-------------
- New bundler (Webpack 5)
- Lazy loaded Dash plugin
- Export ESM tree-shakable module
- Webpack major upgrade from 4 to 5 (latest)
- DashJS upgrade to latest v4.5.2
- VideoJS upgrade to latest v7.20.3


1.9.4 / 2022-11-15
==================

Fixes
-----------
Fix:  Support HLS when using playlist

Changes
-------------
Add analytics


1.9.3 / 2022-09-13
==================

Changes
-----------
- Add an option to disable the poster and set a poster background color instead
- Post IE clean up


1.9.2 / 2022-08-29
==================

Changes
----------
Update Cloudinary sdk to version 1.8.6

Fixes
------------
- Fix: Playlist clicking on Next video icon, the player skips a video


1.9.1 / 2022-04-10
==================

Fixes
------
Fix: ie11 support fix

1.9.0 / 2022-03-28
==================

Fixes
----------
- Fix: Video player with interactionArea + Ad issue

Changes
----------
- Using new SDK , no need to get cloudinary-core-shrinkwrap script anymore
- Update webpack-dev-server version to 4.7.4
- Update webpack-bundle-analyzer to 4.5.0
- Addin syncOffsetTime for interaction area - sync video playing time on zoom
- Remove the use vidoejs.log and replace it with a native console.log function


1.8.0 / 2022-01-31
==================

Changes:
----------
Update Dash.js to version 4.2.1
Update Videojs to 7.17.0

Fixes
-------
Fix: Ad is frozen when using floatingWhenNotVisible
Fix: Replace context-menu plugin
Fix: Set playsinline as default for ios devices
Fix: Icons in playlist mode were missing
Fix: The hotspot is out of the frame in shoppable video
Fix: change hls to vhs in documentation code


1.7.0 / 2022-01-03
==================

Fixes
-----------
Fix: Fire error event if has any HLS mediaRequestsErrored
Fix: Escape video tag id
Fix: support error code 3 on Safari
Fix: Dash seek may pass invalid currentTime value.

1.5.9 / 2021-11-02
==================

Fixes:
--------
Fix: Be able to go back if zoom into a video with an error.
Fix: ie11 support fix

Changes:
----------
Rename player interactionAreas config property to interactionDisplay

1.5.8 / 2021-10-20
==================

Fixes
------- 
- fix : Webpack build support  ie11
- fix : Mark VideoJs font-family as !important
- fix : Hide bigPlayButton when using interaction-areas

1.5.7 / 2021-09-30
==================

Fixes
------- 
Validators only display console warring, do not mark player as invalid

1.6.2-edge.13 / 2021-09-26
==================

Fixes
------
playedEventTimes event was fired once 

1.6.2-edge.12 / 2021-08-17
==================

Changes
------------
set manual interaction areas template using config and not a function

1.6.2-edge.11 / 2021-08-11
==================

Changes
---------
Webpack should not remove console.error

1.6.2-edge.10 / 2021-08-08
==================

Changes
---------
- Add validators for video player configs 
- interaction areas have not been supported in the light version

1.6.2-edge.9 / 2021-08-04
==================

fixes
-----
webpack build fix

changes:
---------
adding a transition to interaction-area items

1.6.2-edge.8 / 2021-07-27
==================

Fixes:
----------
fix: console error when passing transformation array to a source

1.6.2-edge.7 / 2021-07-26
==================

Fixes
-------
Check if interaction areas layout enable fix

1.6.2-edge.6 / 2021-07-25
==================

Fixes:
------------
fix:  interaction-areas layout glitching 
fix : style hover interaction-areas layout 

Changes:
------------
Changing video-player interaction-areas config

1.6.2-edge.5 / 2021-07-22
==================

Fixes
-----------------
fix css glitch for interaction-areas-container
video not working if google analytics script is missing

Changes
---------
improve interaction area layout message

1.6.2-edge.4 / 2021-07-21
==================

Fixes
-------
small fix - check if interactionLayout object is defined

1.6.2-edge.3 / 2021-07-20
==================

Changes:
-------------------
Improve interaction area position function
Add pulse animation to the dots on video zoom
Hide Interaction areas layout message after 2.5 sec

1.6.2-edge.2 / 2021-07-15
==================

Fixes:
-------------
fix:  Do not add video codec if it is already defined.
fix:  Interaction area point should be as video player Skin theme color
fix:  Hover on the mute\unmute button, Video controllers move outside of the video container

1.6.2-edge.1 / 2021-07-13
==================

Fixes:
--------------
fix: in some cases interaction area dots get stuck 
fix: layout message disappears when video on autoplay mode
fix: after zoom out in full screen the interaction areas move (set manually) 
fix: interaction area dots flickering 

Other Changes
--------------
update dependencies

1.6.2-edge.0 / 2021-07-05
==================

Fixes:
--------
fix: source copy, ie11 fix
fix: interaction areas size in full screen are not on the right size

Other Changes
--------------
interaction areas new look

1.6.1-edge.6 / 2021-06-30
==================

Fixes
--------
fix: option { controlBar: false } generates errors 
fix: more ie fix , source copy for ie fix

1.6.1-edge.5 / 2021-06-27
==================

Fixes
---------
IE11 fixes

1.6.1-edge.4 / 2021-06-23
==================

Fixes
--------
fix play big button z-index bug

1.6.1-edge.3 / 2021-06-22
==================

Fixes
------------
fix videos in dash not playing

1.6.1-edge.2 / 2021-06-20
==================

Fixes
--------
reimplement isObj to work in IE11

1.6.1-edge.1 / 2021-06-16
==================

fix
----
fix: interaction-area auto-cropping calculation function

1.6.1-edge.0 / 2021-06-14
==================

fixed:
--------
some refactoring 

1.6.0-edge.2 / 2021-06-14
==================

Fixes
---------
some refactoring
 

1.6.0-edge.1 / 2021-06-13
==================

Fixes
------
fix:  workaround safari hls h265 problem
fix: add a source if there is no codec


1.6.0-edge.0 / 2021-06-02
==================

New functionality and features
------------------------------
* Add interaction areas (#254)
* Add handling non existent texttracks (#252)

Fixes
------------------------------
* Fix fluid posted CSS (#247)
* Fix handleCldError not returning statusCode (#248)
* Fix retry timeout not clearing on play (#240)
* Fix big button disappearing in IE11 (#244)

Other Changes
------------------------------
* Update dependencies (#236)
* Minor refactor for code syntax (linting + let/const)

1.5.3 / 2021-03-29
==================

Fixes
-----
* Fix seek thumbnails for adaptive videos (#232)
* Filter out dash sources on safari (#235)
* Update subtitles crossorigin definition to be "anonymous"
* Fix recommendations displayed in the light version
* Fix autoplay on fallback (#227)
* Fix dash seek behavior and error handling (#228)
* Fix error when playing a second HLS video (#226)
* Fix seek thumbnails image path (#223)
* Fix dash.js error handling: pass dash errors to videojs (#219)

Other Changes
---------------
* Add example of how to force subtitles in an HLS stream (#231)
* Use native hls text tracks by default (#229)
* Add type declaration for cloudinary-core module
* Add example of subtitles for playlistByTag (#220)
* bump dashjs to version 3.2.1
* Bump elliptic from 6.5.3 to 6.5.4
* Bump node-notifier from 8.0.0 to 8.0.1
* Bump ini from 1.3.5 to 1.3.7

1.5.2 / 2021-03-25
==================
* This version is identical to 1.5.1

1.5.2-edge.4 / 2021-03-18
==================

Fixes
-----
* Fix seek thumbnails for adaptive videos (#232)
* Filter out dash sources on safari (#235)
* Update subtitles crossorigin definition to be "anonymous"
* Fix recommendations displayed in the light version

Other Changes
-------------
* Bump elliptic from 6.5.3 to 6.5.4
* Add example of how to force subtitles in an HLS stream (#231)
* bump dashjs to version 3.2.1

1.5.2-edge.3 / 2021-02-22
==================

Fixes
-----
* Fix autoplay on fallback (#227)
* Fix dash seek behavior and error handling (#228)

Other changes
-------------
* Use native hls text tracks by default (#229)

1.5.2-edge.2 / 2021-01-18
==================

* Fix error when playing a second HLS video (#226)

1.5.2-edge.1 / 2020-12-29
==================

* Fix seek thumbnails image path (#223)
* Add type declaration for cloudinary-core module
* Bump node-notifier from 8.0.0 to 8.0.1
* Bump ini from 1.3.5 to 1.3.7

1.5.2-edge.0 / 2020-11-23
==================

* Fix dash.js error handling: pass dash errors to videojs (#219)
* Add example for subtitles for playlistByTag (#220)


1.5.1-edge.0 / 2020-11-22
==================

* Fix: remove adaptive streaming from light version

1.5.0 / 2020-11-10
==================

New functionality and features
------------------------------
* Add support for playing raw url
* Add support for quality selector
* Add support for seekbar thumbnails

Fixes
-----
* Fix null error on source change
* Fix ie11 support in Shoppable Videos
* Fix raw url source type
* Fix shoppable video hotspot timing
* Ignore non existent texttracks
* Fix duplicate logo button
* Fix seek thumbnails in ie11
* Fix dash quality selector
* Fix quality selector in ie11
* Fix text tracks in ie11

Other changes
-------------
* Remove Array.find polyfill
* Update Cloudinary logo
* Set seekThumbnails to false by default
* Generate https sources by default
* Move expose-loader to dev dependencies
* Update dependencies
