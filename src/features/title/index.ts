// The v4 title bar (T086): the title and the subtitle of the source, as text only (FR-030). An own element, not
// `<media-title>`: v4 has two lines, and inside the controls the bar hides with `controls: false` and the error
// display, as in v4. The skin CSS styles it.
import { warn } from '../../core/log.js';
import { fetchMetadata, metadataUrl } from '../../core/video-service.js';
import { VERSION } from '../../core/version.js';
import type { FeatureContext, Teardown } from '../../player/context.js';

// A `<div>`, as v4: the `p` rules of the page do not apply
const line = (className: string): HTMLElement => {
  const element = document.createElement('div');
  element.className = className;
  return element;
};

export function setup({ player, options, source, signal }: FeatureContext): Teardown {
  const bar = document.createElement('div');
  bar.className = 'cld-title-bar';
  const title = line('cld-title-bar-title');
  const subtitle = line('cld-title-bar-subtitle');
  bar.append(title, subtitle);
  const show = (titleText: string, subtitleText: string): void => {
    title.textContent = titleText;
    subtitle.textContent = subtitleText;
    title.hidden = !titleText;
    subtitle.hidden = !subtitleText;
    bar.hidden = !titleText && !subtitleText;
  };
  show(source.info.title, source.info.subtitle);
  (player.querySelector('media-controls-content') as Element).prepend(bar);

  const fromMetadata = source.infoFromMetadata;
  if (fromMetadata.title || fromMetadata.description) {
    const target = { cloud: source.cloud, publicId: source.publicId as string, type: source.type, resourceType: source.resourceType };
    void fetchMetadata(metadataUrl(target, source.queryParams), { version: VERSION, signal, onError: options.debug ? warn : undefined }).then(
      (metadata) => {
        if (!metadata) return;
        // Only text replaces what shows (v4)
        const pick = (use: boolean, value: unknown, current: string): string => (use && typeof value === 'string' && value ? value : current);
        show(pick(fromMetadata.title, metadata.title, source.info.title), pick(fromMetadata.description, metadata.description, source.info.subtitle));
      },
    );
  }
  return () => bar.remove();
}
