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
          publicId: 'sea_turtle',
          logoImageUrl: 'https://res.cloudinary.com/demo/image/upload/c_scale,w_100/cloudinary_logo.png',
          logoOnclickUrl: 'https://cloudinary.com',
        },
      },
    ],
  },
  {
    id: 'download',
    title: 'Download button',
    feature: 'Controls',
    players: [{ options: { cloudName: 'demo', publicId: 'sea_turtle', download: true } }],
  },
  {
    id: 'source-switcher',
    title: 'Source switcher',
    feature: 'Controls',
    description: 'The list goes with the source: the menu lists the labels, else the public IDs.',
    players: [
      {
        options: {
          cloudName: 'demo',
          publicId: 'sea_turtle',
          videoSources: [
            { publicId: 'sea_turtle', label: 'Sea turtle' },
            { publicId: 'dog', label: 'Dog' },
            { publicId: 'snow_horses', label: 'Horses' },
          ],
        },
      },
    ],
  },
  {
    id: 'autoplay-on-scroll',
    title: 'Autoplay on scroll',
    feature: 'Loading',
    layout: 'scroll',
    description: 'Plays while half of the player is in view, and pauses when it is not. Scroll down.',
    players: [{ options: { cloudName: 'demo', publicId: 'sea_turtle', autoplayMode: 'on-scroll' } }],
  },
  {
    id: 'floating-player',
    title: 'Floating player',
    feature: 'Loading',
    layout: 'scroll',
    description: 'Once played, it floats in the bottom right corner while less than half of it is in view. Scroll down.',
    players: [{ options: { cloudName: 'demo', publicId: 'sea_turtle', floatingWhenNotVisible: 'right' } }],
  },
  {
    id: 'google-analytics',
    title: 'Google Analytics',
    feature: 'Analytics',
    description: 'The page defines gtag; the player only calls it. The Events tab lists the hits; this page sends none to Google.',
    players: [{ options: { cloudName: 'demo', publicId: 'sea_turtle', analytics: true } }],
  },
  {
    id: 'cloudinary-analytics',
    title: 'Cloudinary analytics',
    feature: 'Analytics',
    description: 'On by default: each source is one view.',
    players: [{ options: { cloudName: 'demo', publicId: 'sea_turtle', cloudinaryAnalytics: true } }],
  },
  {
    id: 'error-message',
    title: 'Error message',
    feature: 'Basics',
    description: 'An asset that does not exist: the player shows the Cloudinary error.',
    players: [{ options: { cloudName: 'demo', publicId: 'cld-vp-example-no-such-asset' } }],
  },
];
