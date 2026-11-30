// Layer entry (`esm/player.js` on the CDN, a lazy chunk on npm), research.md R-09.
// Import order matters: the player element is defined before the skin's elements (S-3).
import './element.js';
import { defineSkin } from '../skins/v4/skin.js';

defineSkin();

export { createLayer } from './create.js';
