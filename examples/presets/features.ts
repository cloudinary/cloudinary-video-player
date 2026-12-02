import type { Preset } from './types.ts';

export const features: Preset[] = [
  {
    id: 'logo',
    title: 'Custom logo',
    feature: 'Controls',
    players: [
      {
        options: {
          cloudName: 'demo',
          logoImageUrl: 'https://res.cloudinary.com/demo/image/upload/c_scale,w_100/cloudinary_logo.png',
          logoOnclickUrl: 'https://cloudinary.com',
        },
        source: 'sea_turtle',
      },
    ],
  },
  {
    id: 'download',
    title: 'Download button',
    feature: 'Controls',
    players: [{ options: { cloudName: 'demo', download: true }, source: 'sea_turtle' }],
  },
  {
    id: 'source-switcher',
    title: 'Source switcher',
    feature: 'Controls',
    // The list goes with the source: the menu lists the labels, else the public IDs
    players: [
      {
        options: { cloudName: 'demo' },
        calls: [
          [
            'source',
            'sea_turtle',
            {
              videoSources: [
                { publicId: 'sea_turtle', label: 'Sea turtle' },
                { publicId: 'dog', label: 'Dog' },
                { publicId: 'snow_horses', label: 'Horses' },
              ],
            },
          ],
        ],
      },
    ],
  },
  {
    id: 'autoplay-on-scroll',
    title: 'Autoplay on scroll',
    feature: 'Loading',
    layout: 'scroll',
    // Plays while half of the player is in view, and pauses when it is not
    players: [{ options: { cloudName: 'demo', autoplayMode: 'on-scroll' }, source: 'sea_turtle' }],
  },
  {
    id: 'floating-player',
    title: 'Floating player',
    feature: 'Loading',
    layout: 'scroll',
    // Once played, it floats in the bottom right corner of the window while less than half of it is in view
    players: [{ options: { cloudName: 'demo', floatingWhenNotVisible: 'right' }, source: 'sea_turtle' }],
  },
  {
    id: 'google-analytics',
    title: 'Google Analytics',
    feature: 'Analytics',
    // The page loads `gtag`; the player never does. This page has none, so the player warns once.
    players: [{ options: { cloudName: 'demo', analytics: true }, source: 'sea_turtle' }],
  },
  {
    id: 'cloudinary-analytics',
    title: 'Cloudinary analytics',
    feature: 'Analytics',
    // On by default: each source is one view
    players: [{ options: { cloudName: 'demo', cloudinaryAnalytics: true }, source: 'sea_turtle' }],
  },
  {
    id: 'error-message',
    title: 'Error message',
    feature: 'Basics',
    // An asset that does not exist: the player shows the Cloudinary error
    players: [{ options: { cloudName: 'demo' }, source: 'cld-vp-example-no-such-asset' }],
  },
];
