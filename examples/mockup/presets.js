// Generated from examples/presets/*.ts for the mockup only.
export const presets = [
  {
    "id": "minimal-v4",
    "title": "Minimal v4 snippet",
    "feature": "Basics",
    "players": [
      {
        "options": {
          "cloudName": "demo"
        },
        "source": "sea_turtle"
      }
    ]
  },
  {
    "id": "api",
    "title": "Player API",
    "feature": "Basics",
    "players": [
      {
        "options": {
          "cloudName": "demo"
        },
        "source": "sea_turtle",
        "calls": [
          [
            "play"
          ]
        ]
      }
    ]
  },
  {
    "id": "multiple-players",
    "title": "Multiple players",
    "feature": "Basics",
    "players": [
      {
        "options": {
          "cloudName": "demo",
          "loop": true
        },
        "source": "sea_turtle"
      },
      {
        "options": {
          "cloudName": "demo",
          "transformation": {
            "effect": "sepia"
          }
        },
        "source": "dog"
      },
      {
        "options": {
          "cloudName": "demo",
          "showJumpControls": true,
          "posterOptions": {
            "transformation": {
              "effect": "blur:300"
            }
          }
        },
        "source": "snow_horses"
      }
    ]
  },
  {
    "id": "light-skin",
    "title": "Light skin",
    "feature": "Skin",
    "players": [
      {
        "options": {
          "cloudName": "demo",
          "skin": "light"
        },
        "source": "sea_turtle"
      }
    ]
  },
  {
    "id": "colors",
    "title": "Custom colors",
    "feature": "Skin",
    "players": [
      {
        "options": {
          "cloudName": "demo",
          "colors": {
            "base": "#0a1530",
            "accent": "#ffb000"
          }
        },
        "source": "sea_turtle"
      },
      {
        "options": {
          "cloudName": "demo",
          "skin": "light",
          "colors": {
            "accent": "#c8102e"
          }
        },
        "source": "dog"
      }
    ]
  },
  {
    "id": "font-face",
    "title": "Custom font",
    "feature": "Skin",
    "players": [
      {
        "options": {
          "cloudName": "demo",
          "fontFace": "Georgia",
          "title": "Sea turtle",
          "description": "In Georgia"
        },
        "source": "sea_turtle"
      }
    ]
  },
  {
    "id": "title",
    "title": "Title and description",
    "feature": "Controls",
    "players": [
      {
        "options": {
          "cloudName": "demo",
          "title": "Sea turtle",
          "description": "A sea turtle swims over a reef"
        },
        "source": "sea_turtle"
      },
      {
        "options": {
          "cloudName": "demo",
          "skin": "light"
        },
        "calls": [
          [
            "source",
            "dog",
            {
              "info": {
                "title": "Dog",
                "subtitle": "From the info option"
              }
            }
          ]
        ]
      }
    ]
  },
  {
    "id": "speed-and-big-play",
    "title": "Speed button and big play button until the start",
    "feature": "Controls",
    "players": [
      {
        "options": {
          "cloudName": "demo",
          "bigPlayButton": "init",
          "playbackRates": [
            0.5,
            1,
            1.5,
            2
          ]
        },
        "source": "sea_turtle"
      }
    ]
  },
  {
    "id": "all-controls",
    "title": "Every control, with the v4 icons",
    "feature": "Controls",
    "players": [
      {
        "options": {
          "cloudName": "demo",
          "skin": "dark",
          "sourceTypes": [
            "hls"
          ],
          "showJumpControls": true,
          "pictureInPictureToggle": true,
          "playbackRates": [
            0.5,
            1,
            1.5,
            2
          ]
        },
        "source": "sea_turtle"
      },
      {
        "options": {
          "cloudName": "demo",
          "skin": "light",
          "sourceTypes": [
            "hls"
          ],
          "showJumpControls": true,
          "pictureInPictureToggle": true,
          "playbackRates": [
            0.5,
            1,
            1.5,
            2
          ]
        },
        "source": "sea_turtle"
      }
    ]
  },
  {
    "id": "poster",
    "title": "Saved poster",
    "feature": "Poster",
    "players": [
      {
        "factory": "player",
        "options": {
          "cloudName": "demo",
          "publicId": "sea_turtle"
        }
      }
    ]
  },
  {
    "id": "adaptive-streaming",
    "title": "Adaptive streaming",
    "feature": "Streaming",
    "players": [
      {
        "options": {
          "cloudName": "demo",
          "sourceTypes": [
            "hls"
          ]
        },
        "source": "sea_turtle"
      },
      {
        "options": {
          "cloudName": "demo",
          "sourceTypes": [
            "dash"
          ]
        },
        "source": "sea_turtle"
      },
      {
        "options": {
          "cloudName": "demo",
          "sourceTypes": [
            "hls"
          ],
          "adaptiveStreaming": {
            "strategy": "fastStart"
          }
        },
        "source": "sea_turtle"
      }
    ]
  },
  {
    "id": "captions",
    "title": "Captions and subtitles",
    "feature": "Captions and seek bar",
    "players": [
      {
        "options": {
          "cloudName": "demo"
        },
        "calls": [
          [
            "source",
            "outdoors",
            {
              "textTracks": {
                "captions": {
                  "label": "English",
                  "language": "en",
                  "default": true,
                  "url": "https://res.cloudinary.com/demo/raw/upload/outdoors.vtt"
                },
                "subtitles": [
                  {
                    "label": "SRT sample",
                    "language": "en",
                    "url": "https://res.cloudinary.com/prod/raw/upload/video/examples/big_buck_bunny_trailer_720p.srt"
                  }
                ]
              }
            }
          ]
        ]
      },
      {
        "options": {
          "cloudName": "prod"
        },
        "calls": [
          [
            "source",
            "video/examples/cld-imagine_1080p",
            {
              "textTracks": {
                "options": {
                  "theme": "yellow-outlined"
                },
                "captions": {
                  "label": "English (transcript)",
                  "default": true,
                  "wordHighlight": true
                }
              }
            }
          ]
        ]
      }
    ]
  },
  {
    "id": "chapters",
    "title": "Chapters",
    "feature": "Captions and seek bar",
    "players": [
      {
        "options": {
          "cloudName": "demo",
          "chaptersButton": true
        },
        "calls": [
          [
            "source",
            "elephants",
            {
              "chapters": {
                "0": "The herd",
                "15": "At the water",
                "35": "Moving on"
              }
            }
          ]
        ]
      }
    ]
  },
  {
    "id": "seek-thumbnails",
    "title": "Seek thumbnails",
    "feature": "Captions and seek bar",
    "players": [
      {
        "options": {
          "cloudName": "demo",
          "seekThumbnails": true
        },
        "source": "elephants"
      }
    ]
  },
  {
    "id": "ai-highlights-graph",
    "title": "AI highlights graph",
    "feature": "Captions and seek bar",
    "players": [
      {
        "options": {
          "cloudName": "demo",
          "aiHighlightsGraph": true
        },
        "source": "elephants"
      }
    ]
  },
  {
    "id": "playlist",
    "title": "Playlist",
    "feature": "Playlist and overlays",
    "players": [
      {
        "options": {
          "cloudName": "demo"
        },
        "calls": [
          [
            "playlist",
            [
              "sea_turtle",
              "dog",
              "snow_horses"
            ],
            {
              "autoAdvance": 0,
              "repeat": true,
              "presentUpcoming": 5
            }
          ]
        ]
      },
      {
        "options": {
          "cloudName": "demo"
        },
        "calls": [
          [
            "playlistByTag",
            "video_race",
            {
              "autoAdvance": 0,
              "presentUpcoming": 5
            }
          ]
        ]
      }
    ]
  },
  {
    "id": "playlist-widget",
    "title": "Playlist widget",
    "feature": "Playlist and overlays",
    "players": [
      {
        "options": {
          "cloudName": "demo",
          "fluid": true,
          "playlistWidget": {
            "direction": "vertical",
            "total": 4
          }
        },
        "calls": [
          [
            "playlistByTag",
            "video_race",
            {
              "autoAdvance": 0,
              "repeat": true
            }
          ]
        ]
      },
      {
        "options": {
          "cloudName": "demo",
          "fluid": true,
          "playlistWidget": {
            "direction": "horizontal"
          }
        },
        "calls": [
          [
            "playlist",
            [
              "sea_turtle",
              "dog",
              "snow_horses"
            ],
            {
              "autoAdvance": 0
            }
          ]
        ]
      },
      {
        "options": {
          "cloudName": "demo",
          "playlistWidget": {
            "selector": "#players"
          }
        },
        "calls": [
          [
            "playlist",
            [
              "sea_turtle",
              "dog",
              "snow_horses"
            ],
            {
              "autoAdvance": 0
            }
          ]
        ]
      }
    ]
  },
  {
    "id": "recommendations",
    "title": "Recommendations",
    "feature": "Playlist and overlays",
    "players": [
      {
        "options": {
          "cloudName": "demo",
          "autoShowRecommendations": true
        },
        "calls": [
          [
            "source",
            "surf_competition",
            {
              "info": {
                "title": "Surf competition",
                "subtitle": "A movie about a surf competition"
              },
              "recommendations": [
                {
                  "publicId": "finish_line",
                  "info": {
                    "title": "Finish line",
                    "subtitle": "A short video of a finish line",
                    "description": "A description of the finish line movie."
                  },
                  "recommendations": [
                    {
                      "publicId": "surf_competition",
                      "title": "Surf competition"
                    }
                  ]
                },
                {
                  "publicId": "sea_turtle",
                  "title": "Sea turtle"
                },
                {
                  "publicId": "dog",
                  "title": "Dog"
                },
                {
                  "publicId": "snow_horses",
                  "title": "Snow horses"
                }
              ]
            }
          ]
        ]
      }
    ]
  },
  {
    "id": "overlay",
    "title": "Generic overlay",
    "feature": "Playlist and overlays",
    "players": [
      {
        "options": {
          "cloudName": "demo"
        },
        "source": "sea_turtle",
        "calls": [
          [
            "addOverlay",
            {
              "content": {
                "title": "Sea turtles",
                "text": "They can hold their breath for hours."
              },
              "trigger": {
                "at": 3
              },
              "placement": "bottom"
            }
          ],
          [
            "addOverlay",
            {
              "content": {
                "title": "Thanks for watching",
                "text": "Replay, or pick another video."
              },
              "trigger": "ended"
            }
          ]
        ]
      }
    ]
  },
  {
    "id": "ads",
    "title": "Ads (Google IMA)",
    "feature": "Ads",
    "players": [
      {
        "options": {
          "cloudName": "demo",
          "ads": {
            "adTagUrl": "https://pubads.g.doubleclick.net/gampad/ads?iu=/21775744923/external/vmap_ad_samples&sz=640x480&cust_params=sample_ar%3Dpremidpost&ciu_szs=300x250&gdfp_req=1&ad_rule=1&output=vmap&unviewed_position_start=1&env=vp&cmsid=496&vid=short_onecue&correlator="
          }
        },
        "source": "elephants"
      }
    ]
  },
  {
    "id": "logo",
    "title": "Custom logo",
    "feature": "Controls",
    "players": [
      {
        "options": {
          "cloudName": "demo",
          "logoImageUrl": "https://res.cloudinary.com/demo/image/upload/c_scale,w_100/cloudinary_logo.png",
          "logoOnclickUrl": "https://cloudinary.com"
        },
        "source": "sea_turtle"
      }
    ]
  },
  {
    "id": "download",
    "title": "Download button",
    "feature": "Controls",
    "players": [
      {
        "options": {
          "cloudName": "demo",
          "download": true
        },
        "source": "sea_turtle"
      }
    ]
  },
  {
    "id": "source-switcher",
    "title": "Source switcher",
    "feature": "Controls",
    "players": [
      {
        "options": {
          "cloudName": "demo"
        },
        "calls": [
          [
            "source",
            "sea_turtle",
            {
              "videoSources": [
                {
                  "publicId": "sea_turtle",
                  "label": "Sea turtle"
                },
                {
                  "publicId": "dog",
                  "label": "Dog"
                },
                {
                  "publicId": "snow_horses",
                  "label": "Horses"
                }
              ]
            }
          ]
        ]
      }
    ]
  },
  {
    "id": "autoplay-on-scroll",
    "title": "Autoplay on scroll",
    "feature": "Loading",
    "layout": "scroll",
    "players": [
      {
        "options": {
          "cloudName": "demo",
          "autoplayMode": "on-scroll"
        },
        "source": "sea_turtle"
      }
    ]
  },
  {
    "id": "floating-player",
    "title": "Floating player",
    "feature": "Loading",
    "layout": "scroll",
    "players": [
      {
        "options": {
          "cloudName": "demo",
          "floatingWhenNotVisible": "right"
        },
        "source": "sea_turtle"
      }
    ]
  },
  {
    "id": "google-analytics",
    "title": "Google Analytics",
    "feature": "Analytics",
    "players": [
      {
        "options": {
          "cloudName": "demo",
          "analytics": true
        },
        "source": "sea_turtle"
      }
    ]
  },
  {
    "id": "cloudinary-analytics",
    "title": "Cloudinary analytics",
    "feature": "Analytics",
    "players": [
      {
        "options": {
          "cloudName": "demo",
          "cloudinaryAnalytics": true
        },
        "source": "sea_turtle"
      }
    ]
  },
  {
    "id": "error-message",
    "title": "Error message",
    "feature": "Basics",
    "players": [
      {
        "options": {
          "cloudName": "demo"
        },
        "source": "cld-vp-example-no-such-asset"
      }
    ]
  },
  {
    "id": "profiles",
    "title": "Player profile",
    "feature": "Profiles",
    "players": [
      {
        "factory": "player",
        "options": {
          "cloudName": "prod",
          "profile": "demo-profile",
          "publicId": "samples/sea-turtle"
        }
      }
    ]
  },
  {
    "id": "lazy-player",
    "title": "Lazy player",
    "feature": "Loading",
    "players": [
      {
        "options": {
          "cloudName": "demo",
          "lazy": true
        },
        "source": "sea_turtle"
      }
    ]
  },
  {
    "id": "schedule",
    "title": "Scheduled player",
    "feature": "Loading",
    "players": [
      {
        "options": {
          "cloudName": "demo",
          "schedule": {
            "weekly": [
              {
                "day": "Sunday",
                "start": "12:29",
                "duration": 1
              }
            ]
          }
        },
        "source": "sea_turtle"
      }
    ]
  }
];
