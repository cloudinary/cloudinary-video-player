// CDN entry: classic IIFE (`player.min.js`), research.md R-09. It holds the shell, sets
// `window.cloudinary`, registers <cld-video-player> and loads the layer from its own folder.
import '../shell/shell.css';
import { defineElement } from '../shell/element.js';
import { player, players, videoPlayer, videoPlayers } from '../shell/factories.js';
import { setLayerLoader } from '../shell/load-player.js';
import type { LayerModule } from '../shell/types.js';
import { VideoPlayer } from '../shell/video-player.js';

// At top level: `document.currentScript` is null inside callbacks
const base = new URL('.', (document.currentScript as HTMLScriptElement).src);
setLayerLoader(() => import(new URL('esm/player.js', base).href) as Promise<LayerModule>);

const global = window as Window & { cloudinary?: object };
global.cloudinary = Object.assign(global.cloudinary ?? {}, { videoPlayer, videoPlayers, player, players, VideoPlayer });
defineElement();
