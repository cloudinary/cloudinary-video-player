import type { Preset } from './types.ts';

// Google's public IMA sample tag: a VMAP with a pre-roll, a mid-roll at 15 s and a post-roll. IMA needs https.
const AD_TAG =
  'https://pubads.g.doubleclick.net/gampad/ads?iu=/21775744923/external/vmap_ad_samples&sz=640x480&cust_params=sample_ar%3Dpremidpost&ciu_szs=300x250&gdfp_req=1&ad_rule=1&output=vmap&unviewed_position_start=1&env=vp&cmsid=496&vid=short_onecue&correlator=';

export const ads: Preset[] = [
  {
    id: 'ads',
    title: 'Ads (Google IMA)',
    feature: 'Ads',
    description: "Google's sample VMAP: a pre-roll, a mid-roll at 15 s and a post-roll.",
    players: [{ options: { cloudName: 'demo', publicId: 'elephants', ads: { adTagUrl: AD_TAG } } }],
  },
];
