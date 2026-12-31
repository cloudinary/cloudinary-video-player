import { parseAttributes, parseAttributeValue, toOptionName, type ParsedAttributes } from '../core/options/attributes.js';
import { normalizeOptions, type NormalizedOptions, type RawOptions } from '../core/options/normalize.js';
import type { ServiceConfig } from '../core/video-service.js';
import { environment } from './environment.js';

export interface Attribute {
  readonly name: string;
  readonly value: string;
}

/** What the page gave a new player, copied when it was created: later changes on the page do not count. */
export interface GivenOptions {
  /** The attributes of the `<video>`. */
  readonly media: readonly Attribute[];
  /** The attributes of `<cld-video-player>`; none for a `<video>`. */
  readonly element: readonly Attribute[];
  /** The classes of both. */
  readonly className: string;
  readonly options: RawOptions;
}

export interface ReadOptions {
  /** The options without the saved configuration. */
  readonly options: NormalizedOptions;
  /** The attributes, then the options argument, as given: for the option report. */
  readonly layers: RawOptions[];
  /** Debug messages: attributes skipped for invalid JSON. */
  readonly errors: readonly string[];
  /** The options over a saved configuration (FR-010). */
  withSaved(config: ServiceConfig): NormalizedOptions;
}

// Options from `<cld-video-player>` attributes: the kebab-case of any option (contracts/element.md).
function elementAttributes(attributes: readonly Attribute[]): ParsedAttributes {
  const result: ParsedAttributes = { options: {}, errors: [] };
  for (const { name, value } of attributes) {
    if (['id', 'class', 'style'].includes(name) || /^(aria|data)-/.test(name)) continue;
    const option = toOptionName(name);
    try {
      result.options[option] = parseAttributeValue(option, value);
    } catch {
      result.errors.push(`Attribute "${name}" is skipped: its value is not valid JSON.`);
    }
  }
  return result;
}

/** Reads and normalizes the options of a new player (`esm/options.js`): too big for the loader, shared with the layer. */
export function readOptions(given: GivenOptions): ReadOptions {
  const media = parseAttributes(given.media, given.className);
  const element = elementAttributes(given.element);
  const layers = [{ ...media.options, ...element.options }, given.options];
  const env = environment();
  return {
    options: normalizeOptions(layers, env),
    layers,
    errors: [...media.errors, ...element.errors],
    withSaved: ({ playerOptions, sourceOptions }) => normalizeOptions([playerOptions, sourceOptions, ...layers], env),
  };
}
