import type { PlayerOptions } from '../core/options/types.js';
import { startPlayer } from './factories.js';
import { ELEMENT_TAG, type VideoPlayer } from './video-player.js';

// Node has no HTMLElement: importing the package for server-side rendering must not throw (FR-031).
const SafeHTMLElement: typeof HTMLElement = globalThis.HTMLElement ?? (class {} as typeof HTMLElement);

/**
 * `<cld-video-player>` (contracts/element.md): a light-DOM element that creates its player on
 * connect, applies the saved configuration like `player()`, and re-dispatches the public events.
 */
export class CldVideoPlayer extends SafeHTMLElement {
  static readonly observedAttributes: readonly string[] = ['public-id'];

  /** Options set before the element connects. They win over the attributes. */
  // `declare`: a field initializer would overwrite options set before `defineElement()` upgraded the element
  declare options?: PlayerOptions;

  #player: VideoPlayer | undefined;

  /** The player: set on connect, with the same before-ready queue as the factories. */
  get player(): VideoPlayer | undefined {
    return this.#player;
  }

  connectedCallback(): void {
    // A moved element keeps its player
    this.#player ??= startPlayer(this, this.options ?? {}, true).player;
  }

  disconnectedCallback(): void {
    // A move re-attaches the element in the same task: dispose only when it stays out
    setTimeout(() => {
      if (this.isConnected) return;
      this.#player?.dispose();
      this.#player = undefined;
    });
  }

  attributeChangedCallback(_name: string, previous: string | null, value: string | null): void {
    if (value && value !== previous) this.#player?.source(value);
  }
}

/** Registers `<cld-video-player>` once. The CDN loader calls it; npm users call it themselves. */
export function defineElement(): void {
  if (!customElements.get(ELEMENT_TAG)) customElements.define(ELEMENT_TAG, CldVideoPlayer);
}
