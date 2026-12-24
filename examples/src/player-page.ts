// The examples workbench: a rail of presets, the stage where the players run, and an inspector (code, events, edited
// options, console). The players run in this page, so the Code tab shows exactly what runs. Edited options are data:
// parsed as JSON and passed to the public factory, never evaluated.
import type { PlayerOptions } from 'cloudinary-video-player';
import { findPreset, presets, type Preset, type PresetPlayer } from '../presets/index.ts';
import { byId, el, fillIcons, icon, type IconName } from './dom.ts';
import { highlight } from './highlight.ts';
import { asText, renderConsole, renderEvents, type LogEntry, type RecordedEvent } from './inspector.ts';
import { elementAttributes, keyOf, pretty, snippet, type Delivery } from './snippet.ts';

/** The player methods the page calls by name: the preset's `calls`, `on` and `dispose`. */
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
const THEME_KEY = 'cld-examples-theme';
const NARROW = '(max-width: 899px)';
// Public v5 events (contracts/events.md) and the media events of the <video>
const PLAYER_EVENTS = [
  'playerload', 'ready', 'videoload', 'start', 'pausenoseek', 'seek', 'mute', 'unmute', 'percentsplayed',
  'timeplayed', 'qualitychanged', 'sourcechanged', 'error', 'playlistcreated', 'playlistitemchanged',
  'upcomingvideoshow', 'upcomingvideohide', 'adstart', 'adend', 'adserror', 'adtimeout',
];
const MEDIA_EVENTS = [
  'loadstart', 'loadedmetadata', 'loadeddata', 'canplay', 'play', 'playing', 'pause', 'waiting',
  'seeking', 'seeked', 'ended', 'ratechange', 'volumechange', 'error',
];

// ---------- Address: preset, delivery, edited options ----------

const encode = (value: unknown): string =>
  btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(value)))).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '');
const decode = (text: string): unknown =>
  JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(text.replaceAll('-', '+').replaceAll('_', '/')), (char) => char.charCodeAt(0))));

const addressFor = (presetId: string, delivery: Delivery, edits?: PlayerOptions[] | null): string => {
  const params = new URLSearchParams({ preset: presetId, delivery });
  if (edits) params.set('config', encode(edits));
  return `?${params}`;
};

const params = new URLSearchParams(location.search);
const requested = params.get('delivery') ?? 'cdn';
const delivery: Delivery = requested in DELIVERIES ? (requested as Delivery) : 'cdn';
// No preset in the address: the first one. An unknown one: a "not found" message.
const found = params.has('preset') ? findPreset(params.get('preset')) : presets[0];
const preset: Preset = found ?? (presets[0] as Preset);

const readEdits = (): { edits: PlayerOptions[] | null; broken: boolean } => {
  const config = params.get('config');
  if (!config) return { edits: null, broken: false };
  try {
    const edits = decode(config);
    if (!Array.isArray(edits)) throw new TypeError('not a list');
    return { edits: edits as PlayerOptions[], broken: false };
  } catch {
    return { edits: null, broken: true };
  }
};

// ---------- State ----------

const state = {
  ...readEdits(),
  /** The preset players as they run: with the edited options, if any. */
  players: [] as PresetPlayer[],
  instances: [] as ExamplePlayer[],
  run: 0,
  started: 0,
  events: [] as RecordedEvent[],
  logs: [] as LogEntry[],
  /** The player the Code and Config tabs show. */
  pick: 0,
};

// ---------- Rail ----------

const groups = [...new Set(presets.map(({ feature }) => feature))];
const collapsed = new Set<string>();
const railItems = (): HTMLElement[] => [...document.querySelectorAll<HTMLElement>('.group-toggle, .preset')].filter((node) => node.offsetParent);

const renderRail = (): void => {
  const query = byId<HTMLInputElement>('filter').value.trim().toLowerCase();
  const matches = (item: Preset): boolean => !query || `${item.title} ${item.feature} ${item.id}`.toLowerCase().includes(query);
  const sections: HTMLElement[] = [];
  for (const group of groups) {
    const list = presets.filter((item) => item.feature === group && matches(item));
    if (!list.length) continue;
    const open = Boolean(query) || !collapsed.has(group);
    const toggle = el('button', { type: 'button', className: 'group-toggle', ariaExpanded: String(open), dataset: { group } }, icon('chevron'), group, el('span', { className: 'count mono', textContent: String(list.length) }));
    toggle.addEventListener('click', () => {
      if (!collapsed.delete(group)) collapsed.add(group);
      renderRail();
      // The list is new: the focus goes to the same group's new toggle
      railItems().find((node) => node.dataset.group === group)?.focus();
    });
    const items = list.map((item) => {
      const link = el('a', { className: 'preset', href: addressFor(item.id, delivery), dataset: { id: item.id } }, el('span', { className: 'title', textContent: item.title }));
      if (item.players.length > 1) link.append(el('span', { className: 'count mono', textContent: `×${item.players.length}`, title: `${item.players.length} players` }));
      if (found && item.id === preset.id) link.setAttribute('aria-current', 'page');
      return el('li', {}, link);
    });
    sections.push(el('div', { className: 'group' }, toggle, el('ul', { hidden: !open }, ...items)));
  }
  byId('preset-list').replaceChildren(...sections);
  byId('no-match').hidden = sections.length > 0;
  byId('preset-count').textContent = String(presets.length);
  // One tab stop in the list (the current example, else the first item); the arrow keys move in it
  const items = railItems();
  const current = items.find((node) => node.getAttribute('aria-current') === 'page') ?? items[0];
  for (const node of byId('preset-list').querySelectorAll<HTMLElement>('.group-toggle, .preset')) node.tabIndex = node === current ? 0 : -1;
};

const setRail = (open: boolean): void => {
  byId('app').dataset.rail = open ? 'open' : 'closed';
  byId('rail-toggle').setAttribute('aria-expanded', String(open));
};

// ---------- Head and delivery ----------

const renderHead = (): void => {
  document.title = found ? `${preset.title} · Cloudinary Video Player examples` : 'Example not found · Cloudinary Video Player examples';
  byId('crumbs').textContent = found ? `${preset.feature} / ${preset.id}` : '';
  byId('title').textContent = found ? preset.title : 'Example not found';
  byId('desc').textContent = found ? (preset.description ?? '') : '';
  byId('desc').hidden = !byId('desc').textContent;
  byId('edited-tag').hidden = !state.edits;
  const pick = byId<HTMLSelectElement>('player-pick');
  pick.replaceChildren(...preset.players.map((_, index) => el('option', { value: String(index), textContent: `player-${index + 1}` })));
  pick.value = String(state.pick);
  showPick();
};

// The delivery links load the page again: each mode loads the player its own way (test contract: aria-current).
const renderDelivery = (): void => {
  const items = Object.entries(DELIVERIES).map(([mode, label]) => {
    const link = el('a', { href: addressFor(preset.id, mode as Delivery, state.edits), textContent: label });
    if (mode === delivery) link.setAttribute('aria-current', 'page');
    return el('li', {}, link);
  });
  byId('delivery').replaceChildren(...items);
  byId('status-delivery').textContent = DELIVERIES[delivery];
};

// ---------- Player loading and runs ----------

let api: Promise<PlayerApi> | undefined;
// Loads the player the way a customer page does in each delivery mode, once per page.
const loadPlayer = (): Promise<PlayerApi> => {
  api ??=
    delivery === 'npm'
      ? import('cloudinary-video-player/cld-video-player.min.css').then(() => import('cloudinary-video-player') as Promise<PlayerApi>)
      : new Promise((resolve, reject) => {
          document.head.append(el('link', { rel: 'stylesheet', href: './player.min.css' }));
          const script = el('script', { src: './player.min.js' });
          script.addEventListener('load', () => resolve(window.cloudinary ?? {}));
          script.addEventListener('error', () => reject(new Error('The player files did not load.')));
          document.head.append(script);
        });
  return api;
};

const announce = (message: string): void => {
  byId('announcer').textContent = message;
};

const setState = (name: 'loading' | 'ready' | 'playing' | 'error', text: string): void => {
  const node = byId('state');
  node.dataset.state = name;
  const glyph: IconName = name === 'error' ? 'error' : name === 'loading' ? 'loading' : 'ready';
  node.replaceChildren(icon(glyph), el('span', { textContent: text }));
  byId('status-run').textContent = text;
  // The outcome only, not every event: the stage is not a live region
  if (name === 'error' || text === 'Running') announce(`${preset.title}: ${text.toLowerCase()}.`);
};

let eventsFrame = 0;
const record = (name: string, source: RecordedEvent['source'], index: number): void => {
  state.events.push({ name, source, index, at: performance.now() - state.started });
  if (name === 'error') setState('error', 'Error');
  else if (name === 'playing') setState('playing', 'Playing');
  else if (name === 'ready' && byId('state').dataset.state === 'loading') setState('ready', 'Ready');
  eventsFrame ||= requestAnimationFrame(() => {
    eventsFrame = 0;
    renderEvents(state.events, state.players.length);
  });
};

const log = (level: LogEntry['level'], parts: unknown[]): void => {
  state.logs.push({ level, message: parts.map(asText).join(' ').slice(0, 600), at: performance.now() - state.started });
  queueMicrotask(() => renderConsole(state.logs));
};

/** The page's Google tag, as the Code tab shows it, without Google's script. The Events tab lists the hits. */
const defineGtag = (): void => {
  const page = window as Window & { dataLayer?: unknown[]; gtag?: (...args: unknown[]) => void };
  const hits = (page.dataLayer ??= []);
  page.gtag = (...args) => {
    hits.push(args);
    if (args[0] === 'event') record(String(args[1]), 'gtag', 0);
  };
};

/** The settings that make one player differ from the others: options with another value, and the calls. */
const setupOf = (player: PresetPlayer, players: PresetPlayer[]): string => {
  const options = player.options as Record<string, unknown>;
  const same = (key: string): boolean => players.every((other) => JSON.stringify((other.options as Record<string, unknown>)[key]) === JSON.stringify(options[key]));
  const lines = Object.entries(options)
    .filter(([key]) => !same(key))
    .map(([key, value]) => `${keyOf(key)}: ${pretty(value)}`);
  for (const [method, ...args] of player.calls ?? []) lines.push(`${method}(${args.map((arg) => pretty(arg)).join(', ')})`);
  return lines.join('\n');
};

const createMedia = (id: string, player: PresetPlayer): HTMLElement => {
  if (delivery === 'element') {
    // The attributes the Code tab shows
    const element = el('cld-video-player' as 'div', { id });
    for (const [name, value] of elementAttributes(player)) element.setAttribute(name, value);
    return element;
  }
  // `defaultMuted` is the `muted` attribute of the snippet; the `muted` property sets no attribute
  return el('video', { id, className: 'cld-video-player', controls: true, defaultMuted: true });
};

// Creates the player as the Code tab shows it, then makes the preset's calls in the same task.
const start = async (cld: PlayerApi, id: string, player: PresetPlayer, media: HTMLElement): Promise<ExamplePlayer | undefined> => {
  const created =
    delivery === 'element'
      ? (media as HTMLElement & { player?: object }).player
      : player.factory === 'player'
        ? await cld.player?.(id, player.options)
        : cld.videoPlayer?.(id, player.options);
  const instance = created as ExamplePlayer | undefined;
  for (const [method, ...args] of player.calls ?? []) instance?.[method]?.(...args);
  return instance;
};

const disposeAll = (): void => {
  for (const instance of state.instances.splice(0)) {
    try {
      instance.dispose?.();
    } catch (error) {
      console.warn(error);
    }
  }
};

const run = async (): Promise<void> => {
  const current = ++state.run;
  disposeAll();
  Object.assign(state, { events: [], logs: [], started: performance.now() });
  state.players = preset.players.map((player, index) => (state.edits?.[index] ? { ...player, options: state.edits[index] } : player));
  if (state.players.some(({ options }) => options.analytics)) defineGtag();
  renderEvents(state.events, state.players.length);
  renderConsole(state.logs);
  renderCode();
  renderConfig();
  setState('loading', 'Loading');

  const stage = byId('players');
  stage.dataset.count = String(state.players.length);
  stage.dataset.layout = preset.layout ?? '';
  stage.setAttribute('aria-busy', 'true');
  stage.replaceChildren(el('p', { className: 'empty', textContent: 'Loading the player…' }));
  let cld: PlayerApi;
  try {
    cld = await loadPlayer();
  } catch (error) {
    stage.removeAttribute('aria-busy');
    stage.replaceChildren(el('p', { role: 'alert', textContent: 'The player files did not load. Run npm run build, then reload.' }));
    setState('error', 'Not loaded');
    throw error;
  }
  if (current !== state.run) return;

  stage.replaceChildren();
  if (preset.layout === 'scroll') stage.append(el('p', { className: 'stage-note', textContent: 'Scroll down to reach the player.' }));
  const several = state.players.length > 1;
  // In order, so `players[i]` is the player of section i + 1; `player()` resolves after its saved configuration
  for (const [index, player] of state.players.entries()) {
    const id = `player-${index + 1}`;
    const media = el('div', { className: 'media' });
    const section = el('section', { className: 'player', ariaLabel: several ? `${preset.title} ${index + 1}` : preset.title }, media);
    if (several) {
      // Each player shows another setup: its name and what differs, beside the player
      const setup = setupOf(player, state.players);
      section.append(
        el(
          'div',
          { className: 'setup' },
          el('h2', { className: 'setup-title', textContent: player.label ?? `Player ${index + 1}` }),
          el('p', { className: 'setup-id mono', textContent: id }),
          setup ? highlight(el('pre', { className: 'setup-code mono', tabIndex: 0 }), setup) : el('p', { className: 'setup-id', textContent: 'Same settings as the other players.' }),
        ),
      );
    }
    stage.append(section);
    // Media events do not bubble: a capturing listener sees the events of the <video> the player or the element makes.
    // Only events whose target is the media itself count, once each.
    for (const type of MEDIA_EVENTS) {
      media.addEventListener(type, (event) => current === state.run && event.target instanceof HTMLMediaElement && record(type, 'media', index), true);
    }
    const node = createMedia(id, player);
    media.append(node);
    try {
      const instance = await start(cld, id, player, node);
      if (!instance) continue;
      for (const type of PLAYER_EVENTS) instance.on?.(type, () => current === state.run && record(type, 'player', index));
      state.instances.push(instance);
    } catch (error) {
      // The Console tab shows it, and the e2e fixture fails on it
      console.error(error);
    }
  }
  stage.removeAttribute('aria-busy');
  if (byId('state').dataset.state === 'loading') setState('ready', 'Running');
};

// ---------- Code and Config tabs ----------

const shown = (): PresetPlayer => (state.players[state.pick] ?? preset.players[state.pick]) as PresetPlayer;

const renderCode = (): void => {
  highlight(byId('code'), snippet(`player-${state.pick + 1}`, shown(), delivery));
};

const renderConfig = (): void => {
  const player = shown();
  const text = byId<HTMLTextAreaElement>('config-text');
  text.value = JSON.stringify(player.options, null, 2);
  text.removeAttribute('aria-invalid');
  const errors = byId('config-errors');
  delete errors.dataset.kind;
  errors.textContent = '';
  if (state.broken) {
    errors.textContent = 'The edited options in the link are not valid. The example runs with its own options.';
  } else if (player.calls?.length) {
    errors.dataset.kind = 'note';
    errors.textContent = `The player also calls ${player.calls.map(([method]) => `${method}()`).join(', ')} after the factory. The Code tab shows the calls; they are not edited here.`;
  }
};

const applyEdits = (edits: PlayerOptions[] | null): void => {
  Object.assign(state, { edits, broken: false });
  history.replaceState(null, '', addressFor(preset.id, delivery, edits));
  renderHead();
  renderDelivery();
  void run();
};

const runConfig = (): void => {
  const text = byId<HTMLTextAreaElement>('config-text');
  const errors = byId('config-errors');
  let options: PlayerOptions;
  try {
    options = JSON.parse(text.value);
    if (typeof options !== 'object' || options === null || Array.isArray(options)) throw new Error('Enter a JSON object.');
    if (typeof options.cloudName !== 'string' || !/^[\w-]+$/.test(options.cloudName)) throw new Error('Enter a cloud name in "cloudName": letters, digits, "-" and "_".');
  } catch (error) {
    delete errors.dataset.kind;
    errors.textContent = error instanceof SyntaxError ? `Not valid JSON: ${error.message}` : asText(error).replace(/^Error: /, '');
    text.setAttribute('aria-invalid', 'true');
    return;
  }
  applyEdits(state.players.map((player, index) => (index === state.pick ? options : player.options)));
  announce('Options applied. The player runs again.');
};

// ---------- Tabs ----------

const tabs = [...document.querySelectorAll<HTMLElement>('[role="tab"]')];
const selectedTab = (): string | undefined => tabs.find((tab) => tab.getAttribute('aria-selected') === 'true')?.id;

// The player picker applies to Code and Config, for presets with more than one player
function showPick(): void {
  const hide = preset.players.length < 2 || !['tab-code', 'tab-config'].includes(selectedTab() ?? '');
  byId('player-pick').hidden = byId('player-pick-field').hidden = hide;
}

const selectTab = (tab: HTMLElement, focus = false): void => {
  for (const other of tabs) {
    const on = other === tab;
    other.setAttribute('aria-selected', String(on));
    other.tabIndex = on ? 0 : -1;
    byId(other.getAttribute('aria-controls') as string).hidden = !on;
  }
  byId('copy-code').hidden = tab.id !== 'tab-code';
  byId('console-clear').hidden = tab.id !== 'tab-console';
  showPick();
  if (focus) tab.focus();
};

// ---------- Theme, copy, keys ----------

const applyTheme = (theme: 'dark' | 'light'): void => {
  document.documentElement.dataset.theme = theme;
  const button = byId('theme');
  button.setAttribute('aria-pressed', String(theme === 'light'));
  button.dataset.icon = theme === 'light' ? 'moon' : 'sun';
  fillIcons(button.parentElement ?? undefined);
  try {
    localStorage.setItem(THEME_KEY, theme);
  } catch {
    // Storage off: the theme lasts for this page only
  }
};

const copy = async (text: string, button: HTMLElement, label: string): Promise<void> => {
  // navigator.clipboard is missing outside secure contexts
  const copied = await navigator.clipboard?.writeText(text).then(() => true, () => false);
  const result = copied ? 'Copied' : 'Copy failed';
  byId('copy-status').textContent = result;
  const target = button.querySelector('.label-wide') ?? button.lastChild;
  if (!target) return;
  target.textContent = result;
  setTimeout(() => (target.textContent = label), 2000);
};

const move = (step: number): void => {
  const links = [...document.querySelectorAll<HTMLAnchorElement>('.preset')];
  const index = links.findIndex((link) => link.dataset.id === preset.id);
  links[(index + step + links.length) % links.length]?.click();
};

const wire = (): void => {
  const filter = byId<HTMLInputElement>('filter');
  filter.addEventListener('input', renderRail);
  filter.addEventListener('keydown', (event) => {
    const first = railItems().find((node) => node.classList.contains('preset'));
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      first?.focus();
    } else if (event.key === 'Enter') {
      first?.click();
    } else if (event.key === 'Escape') {
      filter.value = '';
      renderRail();
    }
  });
  byId('preset-list').addEventListener('keydown', (event) => {
    if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) return;
    const items = railItems();
    const index = items.indexOf(document.activeElement as HTMLElement);
    if (index < 0) return;
    event.preventDefault();
    if (event.key === 'ArrowUp' && index === 0) return filter.focus();
    const next = { ArrowDown: index + 1, ArrowUp: index - 1, Home: 0, End: items.length - 1 }[event.key] as number;
    items[Math.min(items.length - 1, Math.max(0, next))]?.focus();
  });
  byId('rail-toggle').addEventListener('click', () => setRail(byId('app').dataset.rail !== 'open'));
  byId('rail-close').addEventListener('click', () => {
    setRail(false);
    byId('rail-toggle').focus();
  });
  byId('rerun').addEventListener('click', () => void run());
  byId('theme').addEventListener('click', () => applyTheme(document.documentElement.dataset.theme === 'light' ? 'dark' : 'light'));
  byId('copy-link').addEventListener('click', (event) => void copy(location.href, event.currentTarget as HTMLElement, 'Copy link'));
  byId('copy-code').addEventListener('click', (event) => void copy(byId('code').textContent ?? '', event.currentTarget as HTMLElement, 'Copy code'));
  byId('console-clear').addEventListener('click', () => {
    state.logs = [];
    renderConsole(state.logs);
  });
  byId('status-problems').addEventListener('click', () => selectTab(byId('tab-console'), true));
  byId('player-pick').addEventListener('change', (event) => {
    state.pick = Number((event.target as HTMLSelectElement).value);
    renderCode();
    renderConfig();
  });
  byId('config-run').addEventListener('click', runConfig);
  byId('config-text').addEventListener('keydown', (event) => {
    if (event.key !== 'Enter' || !(event.metaKey || event.ctrlKey)) return;
    event.preventDefault();
    runConfig();
  });
  byId('config-format').addEventListener('click', () => {
    const text = byId<HTMLTextAreaElement>('config-text');
    try {
      text.value = JSON.stringify(JSON.parse(text.value), null, 2);
    } catch {
      runConfig();
    }
  });
  byId('config-reset').addEventListener('click', () => applyEdits(null));
  const shortcuts = byId<HTMLDialogElement>('shortcuts');
  byId('shortcuts-open').addEventListener('click', () => shortcuts.showModal());
  byId('shortcuts-close').addEventListener('click', () => shortcuts.close());
  for (const tab of tabs) {
    tab.addEventListener('click', () => selectTab(tab));
    tab.addEventListener('keydown', (event) => {
      const index = tabs.indexOf(tab);
      const next = ({ ArrowRight: index + 1, ArrowLeft: index - 1, Home: 0, End: tabs.length - 1 } as Record<string, number>)[event.key];
      if (next === undefined) return;
      event.preventDefault();
      selectTab(tabs[(next + tabs.length) % tabs.length] as HTMLElement, true);
    });
  }
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && matchMedia(NARROW).matches && byId('app').dataset.rail === 'open') {
      setRail(false);
      byId('rail-toggle').focus();
      return;
    }
    // Keys pressed in a field or a player are theirs
    const typing = (event.target as HTMLElement).closest('input, textarea, select, [contenteditable], .player');
    if (typing || event.metaKey || event.ctrlKey || event.altKey || shortcuts.open) return;
    const actions: Record<string, () => void> = {
      '/': () => filter.focus(),
      '?': () => shortcuts.showModal(),
      '[': () => move(-1),
      ']': () => move(1),
      r: () => void run(),
      t: () => byId('theme').click(),
    };
    const action = actions[event.key.toLowerCase()];
    if (!action) return;
    event.preventDefault();
    action();
  });
};

// ---------- Errors and warnings to the Console tab ----------

for (const level of ['error', 'warn'] as const) {
  const original = console[level].bind(console);
  console[level] = (...parts: unknown[]) => {
    log(level, parts);
    original(...parts);
  };
}
window.addEventListener('error', ({ error, message }) => log('error', [error ?? message]));
window.addEventListener('unhandledrejection', ({ reason }) => log('error', [reason]));

// ---------- Start ----------

const begin = async (): Promise<void> => {
  fillIcons();
  wire();
  if (matchMedia(NARROW).matches) setRail(false);
  applyTheme(document.documentElement.dataset.theme === 'light' ? 'light' : 'dark');
  renderHead();
  renderRail();
  selectTab(tabs[0] as HTMLElement);
  if (!found) {
    byId('delivery').closest('nav')?.setAttribute('hidden', '');
    byId('players').replaceChildren(el('p', { role: 'alert', textContent: `No example named "${params.get('preset') ?? ''}".` }));
    setState('error', 'Not found');
    return;
  }
  renderDelivery();
  await run();
};

window.examples = { players: state.instances, ready: begin() };
