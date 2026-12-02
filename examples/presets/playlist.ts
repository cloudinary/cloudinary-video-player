import type { Preset } from './types.ts';

export const playlist: Preset[] = [
  {
    id: 'playlist',
    title: 'Playlist',
    feature: 'Playlist and overlays',
    // Previous and next buttons, the auto-advance, and the "Next up" card 5 s before the end; then a list by tag
    players: [
      {
        options: { cloudName: 'demo' },
        calls: [['playlist', ['sea_turtle', 'dog', 'snow_horses'], { autoAdvance: 0, repeat: true, presentUpcoming: 5 }]],
      },
      {
        options: { cloudName: 'demo' },
        calls: [['playlistByTag', 'video_race', { autoAdvance: 0, presentUpcoming: 5 }]],
      },
    ],
  },
  {
    id: 'playlist-widget',
    title: 'Playlist widget',
    feature: 'Playlist and overlays',
    // The items as thumbnails: four tiles beside the player, every item under it, and every item in an element of the
    // page (`selector`, here the end of the players); rows on a small screen
    players: [
      {
        options: { cloudName: 'demo', fluid: true, playlistWidget: { direction: 'vertical', total: 4 } },
        calls: [['playlistByTag', 'video_race', { autoAdvance: 0, repeat: true }]],
      },
      {
        options: { cloudName: 'demo', fluid: true, playlistWidget: { direction: 'horizontal' } },
        calls: [['playlist', ['sea_turtle', 'dog', 'snow_horses'], { autoAdvance: 0 }]],
      },
      {
        options: { cloudName: 'demo', playlistWidget: { selector: '#players' } },
        calls: [['playlist', ['sea_turtle', 'dog', 'snow_horses'], { autoAdvance: 0 }]],
      },
    ],
  },
  {
    id: 'recommendations',
    title: 'Recommendations',
    feature: 'Playlist and overlays',
    // The end screen, as the v4 demo: four recommended videos when the video ends, the first one with its subtitle and
    // description. A click plays one; `finish_line` recommends the first video back.
    players: [
      {
        options: { cloudName: 'demo', autoShowRecommendations: true },
        calls: [
          [
            'source',
            'surf_competition',
            {
              info: { title: 'Surf competition', subtitle: 'A movie about a surf competition' },
              recommendations: [
                {
                  publicId: 'finish_line',
                  info: { title: 'Finish line', subtitle: 'A short video of a finish line', description: 'A description of the finish line movie.' },
                  recommendations: [{ publicId: 'surf_competition', title: 'Surf competition' }],
                },
                { publicId: 'sea_turtle', title: 'Sea turtle' },
                { publicId: 'dog', title: 'Dog' },
                { publicId: 'snow_horses', title: 'Snow horses' },
              ],
            },
          ],
        ],
      },
    ],
  },
  {
    id: 'overlay',
    title: 'Generic overlay',
    feature: 'Playlist and overlays',
    // Text overlays: a band at the bottom from 3 s on, and a full overlay at the end
    players: [
      {
        options: { cloudName: 'demo' },
        source: 'sea_turtle',
        calls: [
          ['addOverlay', { content: { title: 'Sea turtles', text: 'They can hold their breath for hours.' }, trigger: { at: 3 }, placement: 'bottom' }],
          ['addOverlay', { content: { title: 'Thanks for watching', text: 'Replay, or pick another video.' }, trigger: 'ended' }],
        ],
      },
    ],
  },
];
