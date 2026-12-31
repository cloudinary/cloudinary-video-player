// CDN entry: classic IIFE (`player.min.js`), research.md R-09. It holds the shell, sets
// `window.cloudinary`, registers <cld-video-player> and loads the lazy modules from its own folder.
import { SHARED_CDN } from '../core/url/cloud.js';
import '../shell/shell.css';
import { defineElement } from '../shell/element.js';
import { player, players, videoPlayer, videoPlayers } from '../shell/factories.js';
import { setLoaders } from '../shell/load-player.js';
import type { ConfigModule, LayerModule, OptionsModule, PlaylistModule, PosterModule, ReportModule, ScheduleModule } from '../shell/types.js';
import { VideoPlayer } from '../shell/video-player.js';

// At top level: `document.currentScript` is null inside callbacks
const base = new URL('.', (document.currentScript as HTMLScriptElement).src);
// The poster comes from there: the connection opens while the code loads. Unused with a private CDN or a custom domain.
document.head.append(Object.assign(document.createElement('link'), { rel: 'preconnect', href: `https://${SHARED_CDN}` }));

setLoaders({
  player: () => import(new URL('esm/player.js', base).href) as Promise<LayerModule>,
  poster: () => import(new URL('esm/poster.js', base).href) as Promise<PosterModule>,
  options: () => {
    // The code of the options and the poster (tsdown.config.ts), with the small modules that import it, not after them
    import(new URL('esm/start.js', base).href).catch(() => {});
    return import(new URL('esm/options.js', base).href) as Promise<OptionsModule>;
  },
  report: () => import(new URL('esm/report.js', base).href) as Promise<ReportModule>,
  config: () => import(new URL('esm/config.js', base).href) as Promise<ConfigModule>,
  schedule: () => import(new URL('esm/schedule.js', base).href) as Promise<ScheduleModule>,
  playlist: () => import(new URL('esm/playlist.js', base).href) as Promise<PlaylistModule>,
});

const global = window as Window & { cloudinary?: object };
global.cloudinary = Object.assign(global.cloudinary ?? {}, { videoPlayer, videoPlayers, player, players, VideoPlayer });
defineElement();
