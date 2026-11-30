import { findPreset, type PresetPlayer } from '../presets/index.ts';
import { elementAttributes, snippet, type Delivery } from './snippet.ts';

/** The player methods the page calls by name: `source` and the preset's `calls`. */
type ExamplePlayer = Partial<Record<string, (...args: unknown[]) => unknown>>;

interface PlayerApi {
  videoPlayer?: (id: string, options: object) => object;
  player?: (id: string, options: object) => Promise<object>;
}

declare global {
  interface Window {
    /** Test contract of the examples site only (test-plan.md §4); never set by the library. */
    examples: { players: unknown[]; ready: Promise<void> };
    cloudinary?: PlayerApi;
  }
}

const DELIVERIES: Record<Delivery, string> = { cdn: 'Classic script', npm: 'npm import', element: 'Custom element' };

const params = new URLSearchParams(location.search);
const preset = findPreset(params.get('preset'));
const requested = params.get('delivery') ?? 'cdn';
const delivery: Delivery = requested in DELIVERIES ? (requested as Delivery) : 'cdn';
const players: unknown[] = [];

const byId = (id: string): HTMLElement => document.getElementById(id) as HTMLElement;

const loadScript = (src: string): Promise<void> =>
  new Promise((resolve, reject) => {
    const script = Object.assign(document.createElement('script'), { src, onload: resolve, onerror: reject });
    document.head.append(script);
  });

const loadStyle = (href: string): void => {
  document.head.append(Object.assign(document.createElement('link'), { rel: 'stylesheet', href }));
};

// Loads the player the way a customer page does in each delivery mode.
const loadPlayer = async (): Promise<PlayerApi> => {
  if (delivery === 'npm') {
    await import('cloudinary-video-player/cld-video-player.min.css');
    return (await import('cloudinary-video-player')) as PlayerApi;
  }
  loadStyle('./player.min.css');
  await loadScript('./player.min.js');
  return window.cloudinary ?? {};
};

const createMedia = (id: string, player: PresetPlayer): HTMLElement => {
  if (delivery === 'element') {
    const element = document.createElement('cld-video-player');
    element.id = id;
    // The attributes the code panel shows
    for (const [name, value] of elementAttributes(player)) element.setAttribute(name, value);
    return element;
  }
  // `defaultMuted` is the `muted` attribute of the snippet; the `muted` property sets no attribute
  return Object.assign(document.createElement('video'), { id, className: 'cld-video-player', controls: true, defaultMuted: true });
};

const codePanel = (code: string): HTMLElement => {
  const panel = document.createElement('div');
  panel.className = 'code';
  // Focusable, so keyboard users can scroll a long snippet
  const pre = Object.assign(document.createElement('pre'), { tabIndex: 0 });
  pre.append(Object.assign(document.createElement('code'), { textContent: code }));
  const button = Object.assign(document.createElement('button'), { type: 'button', textContent: 'Copy code' });
  const status = Object.assign(document.createElement('span'), { className: 'visually-hidden' });
  status.setAttribute('role', 'status');
  button.addEventListener('click', async () => {
    // navigator.clipboard is missing outside secure contexts
    const copied = await navigator.clipboard?.writeText(code).then(() => true, () => false);
    status.textContent = button.textContent = copied ? 'Copied' : 'Copy failed';
    setTimeout(() => (button.textContent = 'Copy code'), 2000);
  });
  panel.append(button, status, pre);
  return panel;
};

const renderDeliveryNav = (presetId: string): void => {
  const items = Object.entries(DELIVERIES).map(([mode, label]) => {
    const link = Object.assign(document.createElement('a'), { href: `?preset=${presetId}&delivery=${mode}`, textContent: label });
    if (mode === delivery) link.setAttribute('aria-current', 'page');
    const item = document.createElement('li');
    item.append(link);
    return item;
  });
  byId('delivery').replaceChildren(...items);
};

// Creates the player as the code panel shows it, then makes the preset's calls in the same task.
const start = async (api: PlayerApi, id: string, player: PresetPlayer, media: HTMLElement): Promise<object | undefined> => {
  // The element starts its own player when it connects, with the source in its attributes.
  const element = delivery === 'element';
  const created = element
    ? (media as HTMLElement & { player?: object }).player
    : player.factory === 'player'
      ? await api.player?.(id, player.options)
      : api.videoPlayer?.(id, player.options);
  if (!created) return undefined;
  const instance = created as ExamplePlayer;
  if (!element && player.source) instance.source?.(player.source);
  for (const [method, ...args] of player.calls ?? []) instance[method]?.(...args);
  return instance;
};

const message = (text: string, role?: 'alert'): HTMLElement => {
  const paragraph = Object.assign(document.createElement('p'), { className: role ? '' : 'muted', textContent: text });
  if (role) paragraph.setAttribute('role', role);
  return paragraph;
};

const render = async (): Promise<void> => {
  const container = byId('players');
  if (!preset) {
    byId('delivery').closest('nav')?.setAttribute('hidden', '');
    byId('title').textContent = 'Example not found';
    container.replaceChildren(message(`No preset named "${params.get('preset') ?? ''}".`, 'alert'));
    return;
  }
  document.title = `${preset.title} · Cloudinary Video Player`;
  byId('title').textContent = preset.title;
  renderDeliveryNav(preset.id);
  container.classList.toggle('layout-scroll', preset.layout === 'scroll');
  container.setAttribute('aria-busy', 'true');
  container.replaceChildren(message('Loading the player…'));
  let api: PlayerApi;
  try {
    api = await loadPlayer();
  } catch (error) {
    container.removeAttribute('aria-busy');
    container.replaceChildren(message('The player files did not load. Run npm run build, then reload.', 'alert'));
    throw error;
  }
  container.replaceChildren();
  // In order, so `players[i]` is the player of section i + 1; `player()` resolves after its saved configuration.
  for (const [index, player] of preset.players.entries()) {
    const id = `player-${index + 1}`;
    const section = Object.assign(document.createElement('section'), { className: 'player' });
    section.setAttribute('aria-label', preset.players.length > 1 ? `${preset.title} ${index + 1}` : preset.title);
    const media = createMedia(id, player);
    section.append(media, codePanel(snippet(id, player, delivery)));
    container.append(section);
    const instance = await start(api, id, player, media);
    if (instance) players.push(instance);
  }
  container.removeAttribute('aria-busy');
};

window.examples = { players, ready: render() };
