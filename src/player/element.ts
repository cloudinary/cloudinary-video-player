import { createPlayer } from '@videojs/html';
import { videoFeatures } from '@videojs/html/video';

/** The Video.js 10 player element: it owns the store. Not a public tag. */
export const PLAYER_TAG = 'cld-videojs-player';

/**
 * The parts of the player element that the layer uses. Written out because its own type needs
 * `@videojs/core` names; the `satisfies` below checks it against the real element.
 */
export interface VideojsPlayer extends HTMLElement {
  poster?: string | null;
  readonly store: {
    readonly isFullscreen: boolean;
    requestFullscreen(): Promise<unknown>;
    exitFullscreen(): Promise<unknown>;
    subscribe(listener: () => void): () => void;
  };
}

const { PlayerElement } = createPlayer({ features: videoFeatures });

// Defined when this module runs, before the skin registers <media-container>: a container
// defined first never finds its player, and fullscreen loses the overlays (S-3).
if (!customElements.get(PLAYER_TAG)) customElements.define(PLAYER_TAG, PlayerElement satisfies new () => VideojsPlayer);
