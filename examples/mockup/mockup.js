// v5 examples workbench (mockup). One page for every preset: rail, stage, inspector.
// The players run in this page, so the Code tab shows exactly what runs. The edited options are
// data: parsed as JSON, passed to the public factory, shown with textContent; never evaluated.
import { presets as rawPresets } from './presets.js';

// Flat options (spec Q-1): a first `source(id, options)` call becomes `publicId` plus top-level
// options. The real presets will be written this way; `source()` stays possible for presets that
// show the call itself.
const flatten = (player) => {
  const [first, ...rest] = player.calls ?? [];
  if (player.source || first?.[0] !== 'source') return player;
  const [, publicId, sourceOptions] = first;
  return { ...player, options: { ...player.options, ...sourceOptions }, source: publicId, calls: rest.length ? rest : undefined };
};
const presets = rawPresets.map((preset) => ({ ...preset, players: preset.players.map(flatten) }));

const PLAYER_JS = '../../dist/player.min.js';
const PLAYER_CSS = '../../dist/player.min.css';
const CDN = 'https://cdn.jsdelivr.net/npm/cloudinary-video-player@5/dist';
const THEME_KEY = 'cld-examples-theme';
const DELIVERIES = { cdn: 'Classic script', npm: 'npm import', element: 'Custom element' };
// Public v5 events (contracts/events.md) and the media events of the <video>.
const PLAYER_EVENTS = [
  'playerload', 'ready', 'videoload', 'start', 'pausenoseek', 'seek', 'mute', 'unmute', 'percentsplayed',
  'timeplayed', 'qualitychanged', 'sourcechanged', 'error', 'playlistcreated', 'playlistitemchanged',
  'upcomingvideoshow', 'upcomingvideohide', 'adstart', 'adend', 'ads-ad-started', 'adserror', 'adtimeout',
];
const MEDIA_EVENTS = [
  'loadstart', 'loadedmetadata', 'loadeddata', 'canplay', 'play', 'playing', 'pause', 'waiting',
  'seeking', 'seeked', 'ended', 'ratechange', 'volumechange', 'error',
];
// Short notes per preset for the mockup; the real page would read a `description` field (spec Q-3).
// What each player of a multi-player preset shows (spec Q-4: a `label` on each player).
const LABELS = {
  'multiple-players': ['Loops', 'Sepia effect on the video', 'Jump controls and a blurred poster'],
  colors: ['Custom base and accent colors', 'Light skin with a red accent'],
  title: ['Title and description options', 'Title from the source info'],
  'all-controls': ['Dark skin', 'Light skin'],
  'adaptive-streaming': ['HLS', 'DASH', 'HLS with the fast-start strategy'],
  captions: ['Captions and an SRT subtitle file', 'Transcript captions with word highlight'],
  playlist: ['Playlist from a list of public IDs', 'Playlist from a tag'],
  'playlist-widget': ['Vertical widget, from a tag', 'Horizontal widget', 'Widget in another element'],
};

// Settings as a JavaScript object literal: short values on one line, long ones indented.
const IDENT = /^[A-Za-z_$][\w$]*$/;
const keyOf = (key) => (IDENT.test(key) ? key : JSON.stringify(key));
const inline = (value) => {
  if (Array.isArray(value)) return `[${value.map(inline).join(', ')}]`;
  if (value && typeof value === 'object') return `{ ${Object.entries(value).map(([k, v]) => `${keyOf(k)}: ${inline(v)}`).join(', ')} }`;
  return JSON.stringify(value);
};
const pretty = (value, indent = '') => {
  const short = inline(value);
  if (short.length <= 56 || !value || typeof value !== 'object') return short;
  const inner = `${indent}  `;
  const items = Array.isArray(value)
    ? value.map((v) => inner + pretty(v, inner))
    : Object.entries(value).map(([k, v]) => `${inner}${keyOf(k)}: ${pretty(v, inner)}`);
  const [open, close] = Array.isArray(value) ? ['[', ']'] : ['{', '}'];
  return `${open}\n${items.join(',\n')}\n${indent}${close}`;
};

// The settings that make one player differ from the others: options with a different value,
// the public ID and the calls. Shared settings (for example cloudName) are left out.
function setupOf(player, players) {
  const same = (key) => players.every((other) => JSON.stringify(other.options[key]) === JSON.stringify(player.options[key]));
  const lines = Object.entries(player.options).filter(([key]) => !same(key)).map(([key, value]) => `${keyOf(key)}: ${pretty(value)}`);
  if (player.source && !players.every((other) => other.source === player.source)) lines.unshift(`publicId: ${JSON.stringify(player.source)}`);
  for (const [method, ...args] of player.calls ?? []) lines.push(`${method}(${args.map((arg) => pretty(arg)).join(', ')})`);
  return lines.join('\n');
}

// ---------- Syntax colors: a small tokenizer, text nodes and spans only (no markup parsing) ----------

const TOKENS = new RegExp([
  String.raw`(?<comment>\/\/.*|<!--[\s\S]*?-->)`,
  String.raw`(?<string>"(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'|` + '`[^`]*`)',
  String.raw`(?<keyword>\b(?:const|let|import|from|await|new|function|return)\b|(?<=<\/?)[a-z][\w-]*)`,
  String.raw`(?<key>\b[A-Za-z_$][\w$-]*(?=\s*[:=](?!:)))`,
  String.raw`(?<number>\b\d+(?:\.\d+)?\b|\b(?:true|false|null)\b)`,
].join('|'), 'g');

const highlighted = (node, text) => (highlight(node, text), node);

function highlight(node, text) {
  node.replaceChildren();
  let last = 0;
  for (const match of text.matchAll(TOKENS)) {
    let type = Object.keys(match.groups).find((name) => match.groups[name] !== undefined);
    const end = match.index + match[0].length;
    // A quoted string followed by a colon is an object key (JSON style).
    if (type === 'string' && /^\s*:/.test(text.slice(end))) type = 'key';
    node.append(text.slice(last, match.index), el('span', { className: `tok-${type}`, textContent: match[0] }));
    last = end;
  }
  node.append(text.slice(last));
}

const DESCRIPTIONS = {
  'minimal-v4': 'The smallest v4 setup runs unchanged: a cloud name and a public ID.',
  api: 'source() and play() in the same task as the factory: the player runs them once it is ready.',
  'multiple-players': 'Different options per player: none of them reaches another player.',
  captions: 'A VTT file and an SRT file; then a Cloudinary transcript with the spoken word highlighted.',
  chapters: 'Chapters from a VTT file, from a list on the source, and taken automatically.',
  'error-message': 'An asset that does not exist: the player shows the Cloudinary error.',
  'autoplay-on-scroll': 'Plays while half of the player is in view, and pauses when it is not. Scroll the stage.',
  'floating-player': 'Once played, it floats in the corner while less than half of it is in view. Scroll the stage.',
  'google-analytics': 'The page loads gtag; the player never does. This page has none, so the player warns once.',
  'cloudinary-analytics': 'On by default: each source is one view.',
  'source-switcher': 'The list goes with the source: the menu lists the labels, else the public IDs.',
};

const $ = (id) => document.getElementById(id);
const el = (tag, { dataset, ...props } = {}, ...children) => {
  const node = Object.assign(document.createElement(tag), props);
  Object.assign(node.dataset, dataset);
  node.append(...children);
  return node;
};

// ---------- Icons: constant markup only ----------

const PATHS = {
  play: '<path d="M5 3.2v9.6l7.6-4.8z" fill="currentColor" stroke="none"/>',
  rerun: '<path d="M13.2 8.6A5.2 5.2 0 1 1 11.6 4"/><path d="M12.5 1.5v3h-3"/>',
  link: '<path d="M6.5 9.5l3-3"/><path d="M7.2 4.8l1-1a2.8 2.8 0 0 1 4 4l-1 1M8.8 11.2l-1 1a2.8 2.8 0 0 1-4-4l1-1"/>',
  copy: '<rect x="5.5" y="5.5" width="8" height="8" rx="1"/><path d="M3.5 10.5h-1v-8h8v1"/>',
  keyboard: '<rect x="1.5" y="4" width="13" height="8" rx="1.5"/><path d="M4.5 7h.01M7 7h.01M9.5 7h.01M12 7h.01M5 9.8h6"/>',
  list: '<path d="M2 3.5h12M2 8h12M2 12.5h12"/>',
  sun: '<circle cx="8" cy="8" r="3"/><path d="M8 1v1.5M8 13.5V15M1 8h1.5M13.5 8H15M3 3l1 1M12 12l1 1M3 13l1-1M12 4l1-1"/>',
  moon: '<path d="M13.5 9.5A5.5 5.5 0 1 1 6.5 2.5a4.5 4.5 0 0 0 7 7z"/>',
  error: '<circle cx="8" cy="8" r="6"/><path d="M6 6l4 4M10 6l-4 4"/>',
  warning: '<path d="M8 2.2l6.2 11H1.8z"/><path d="M8 6.5v3M8 11.3h.01"/>',
  ready: '<circle cx="8" cy="8" r="6"/><path d="M5.5 8.2l1.8 1.8 3.3-3.6"/>',
  loading: '<path d="M8 2a6 6 0 1 1-6 6" class="spin"/>',
  chevron: '<path d="M6 4l4 4-4 4"/>',
  close: '<path d="M4 4l8 8M12 4l-8 8"/>',
};
function icon(name) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('class', `icon icon-${name}`);
  svg.setAttribute('viewBox', '0 0 16 16');
  svg.setAttribute('aria-hidden', 'true');
  svg.innerHTML = PATHS[name];
  return svg;
}
function fillIcons(root = document) {
  for (const node of root.querySelectorAll('[data-icon]')) {
    node.querySelector(':scope > .icon')?.remove();
    node.prepend(icon(node.dataset.icon));
  }
}

// ---------- Address: preset, delivery, edited options ----------

const encode = (value) => btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(value)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const decode = (text) => JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(text.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0))));

function readAddress() {
  const params = new URLSearchParams(location.search);
  const preset = presets.find((p) => p.id === params.get('preset')) ?? presets[0];
  const delivery = params.get('delivery') in DELIVERIES ? params.get('delivery') : 'cdn';
  let edits = null;
  let broken = false;
  if (params.has('config')) {
    try {
      edits = decode(params.get('config'));
      if (!Array.isArray(edits)) throw new Error('not a list');
    } catch {
      broken = true;
    }
  }
  return { preset, delivery, edits, broken };
}

function addressFor(presetId, delivery, edits) {
  const params = new URLSearchParams({ preset: presetId, delivery });
  if (edits) params.set('config', encode(edits));
  return `?${params}`;
}

// ---------- Flat options: `cloudName`, `publicId` and player options at the top level ----------

const flatOf = (player) => ({ ...player.options, ...(player.source && { publicId: player.source }) });
function playerOf(flat, original) {
  const { publicId, ...options } = flat;
  return { ...original, options, source: publicId };
}

// ---------- Code snippet (port of examples/src/snippet.ts) ----------

const kebab = (key) => key.replace(/[A-Z]/g, (l) => `-${l.toLowerCase()}`);
const literal = (value) => (typeof value === 'string' ? `'${value}'` : JSON.stringify(value));
const htmlAttribute = ([name, value]) => (value ? `${name}="${value.replaceAll('"', '&quot;')}"` : name);
const elementAttributes = (player) => [
  ...Object.entries({ ...player.options, ...(player.source && { publicId: player.source }) })
    .filter(([, value]) => value !== undefined)
    .map(([key, value]) => [kebab(key), typeof value === 'object' ? JSON.stringify(value) : String(value)]),
  ['controls', ''],
  ['muted', ''],
];
const callLines = (player) => (player.calls ?? []).map(([m, ...args]) => `\nplayer.${m}(${args.map(literal).join(', ')});`).join('');

function snippet(id, player, delivery) {
  if (delivery === 'element') {
    const script = player.calls ? `\n<script>\n  const player = document.getElementById('${id}').player;${callLines(player).replaceAll('\n', '\n  ')}\n</script>` : '';
    return `<script src="${CDN}/player.min.js"></script>\n<link rel="stylesheet" href="${CDN}/player.min.css">\n\n<cld-video-player id="${id}" ${elementAttributes(player).map(htmlAttribute).join(' ')}></cld-video-player>${script}`;
  }
  const options = JSON.stringify(player.options, null, 2);
  const source = player.source ? `\nplayer.source('${player.source}');` : '';
  const saved = player.factory === 'player';
  const factory = delivery === 'npm' ? (saved ? 'createPlayer' : 'videoPlayer') : `cloudinary.${player.factory ?? 'videoPlayer'}`;
  const create = `const player = ${saved ? 'await ' : ''}${factory}('${id}', ${options});${source}${callLines(player)}`;
  if (delivery === 'npm') {
    return `import { ${saved ? 'player as createPlayer' : 'videoPlayer'} } from 'cloudinary-video-player';\nimport 'cloudinary-video-player/cld-video-player.min.css';\n\n// <video id="${id}" class="cld-video-player" controls muted></video>\n${create}`;
  }
  return `<link rel="stylesheet" href="${CDN}/player.min.css">\n<script src="${CDN}/player.min.js"></script>\n\n<video id="${id}" class="cld-video-player" controls muted></video>\n<script${saved ? ' type="module"' : ''}>\n  ${create.replaceAll('\n', '\n  ')}\n</script>`;
}

// ---------- State ----------

const state = {
  ...readAddress(),
  players: [], // the preset players as they run (edited or not)
  instances: [],
  run: 0,
  started: 0,
  events: [],
  logs: [],
  pick: 0,
};
window.examples = { players: state.instances, ready: Promise.resolve() };

// ---------- Rail ----------

const groups = [...new Set(presets.map((p) => p.feature))];
const collapsed = new Set();

function renderRail() {
  const query = $('filter').value.trim().toLowerCase();
  const matches = (p) => !query || `${p.title} ${p.feature} ${p.id}`.toLowerCase().includes(query);
  const sections = [];
  for (const group of groups) {
    const list = presets.filter((p) => p.feature === group && matches(p));
    if (!list.length) continue;
    const open = query || !collapsed.has(group);
    const toggle = el('button', { type: 'button', className: 'group-toggle' }, icon('chevron'), group, el('span', { className: 'count mono', textContent: list.length }));
    toggle.setAttribute('aria-expanded', String(Boolean(open)));
    toggle.addEventListener('click', () => {
      collapsed.has(group) ? collapsed.delete(group) : collapsed.add(group);
      renderRail();
    });
    const ul = el('ul');
    ul.hidden = !open;
    for (const p of list) {
      const link = el('a', { className: 'preset', href: addressFor(p.id, state.delivery), dataset: { id: p.id } }, el('span', { className: 'title', textContent: p.title }));
      if (p.players.length > 1) link.append(el('span', { className: 'count mono', textContent: `×${p.players.length}`, title: `${p.players.length} players` }));
      if (p.id === state.preset.id) link.setAttribute('aria-current', 'page');
      link.addEventListener('click', (event) => {
        if (event.metaKey || event.ctrlKey || event.shiftKey) return;
        event.preventDefault();
        go(p.id, state.delivery);
        if (matchMedia('(max-width: 899px)').matches) setRail(false);
      });
      ul.append(el('li', {}, link));
    }
    sections.push(el('div', { className: 'group' }, toggle, ul));
  }
  $('preset-list').replaceChildren(...sections);
  $('no-match').hidden = sections.length > 0;
  $('preset-count').textContent = presets.length;
}

function setRail(open) {
  $('app').dataset.rail = open ? 'open' : 'closed';
  $('rail-toggle').setAttribute('aria-expanded', String(open));
}

// ---------- Delivery nav (test contract: navigation "Delivery", aria-current) ----------

function renderDelivery() {
  const items = Object.entries(DELIVERIES).map(([mode, label]) => {
    const link = el('a', { href: addressFor(state.preset.id, mode, state.edits), textContent: label });
    if (mode === state.delivery) link.setAttribute('aria-current', 'page');
    // npm needs a module build: a new page load, as the real page would do
    link.addEventListener('click', (event) => {
      if (mode === 'npm' || event.metaKey || event.ctrlKey) return;
      event.preventDefault();
      go(state.preset.id, mode, state.edits);
    });
    return el('li', {}, link);
  });
  $('delivery').replaceChildren(...items);
  $('status-delivery').textContent = DELIVERIES[state.delivery];
}

// ---------- Player loading and runs ----------

let api;
function loadPlayer() {
  api ??= new Promise((resolve, reject) => {
    document.head.append(el('link', { rel: 'stylesheet', href: PLAYER_CSS }));
    const script = el('script', { src: PLAYER_JS });
    script.onload = () => resolve(window.cloudinary ?? {});
    script.onerror = () => reject(new Error('The player files did not load.'));
    document.head.append(script);
  });
  return api;
}

function setState(name, text) {
  const node = $('state');
  node.dataset.state = name;
  node.replaceChildren(icon(name === 'error' ? 'error' : name === 'loading' ? 'loading' : 'ready'), el('span', { textContent: text }));
  $('status-run').textContent = text;
  // Announce the outcome only, not every event: the stage itself is not a live region.
  if (name === 'error' || text === 'Running') announce(`${state.preset.title}: ${text.toLowerCase()}.`);
}

function record(name, group, index) {
  const at = performance.now() - state.started;
  state.events.push({ name, group, index, at });
  if (group === 'error' || name === 'error') setState('error', 'Error');
  else if (name === 'playing') setState('playing', 'Playing');
  else if (name === 'ready' && $('state').dataset.state === 'loading') setState('ready', 'Ready');
  scheduleEvents();
}

function disposeAll() {
  for (const instance of state.instances.splice(0)) {
    try {
      instance.dispose?.();
    } catch (error) {
      log('warn', error);
    }
  }
}

async function run() {
  const run = ++state.run;
  disposeAll();
  state.events = [];
  state.logs = [];
  state.started = performance.now();
  renderEvents();
  renderConsole();
  setState('loading', 'Loading');

  const { preset, delivery } = state;
  state.players = preset.players.map((player, i) => (state.edits?.[i] ? playerOf(state.edits[i], player) : player));
  const stage = $('players');
  stage.dataset.count = String(state.players.length);
  stage.dataset.layout = preset.layout ?? '';
  stage.setAttribute('aria-busy', 'true');
  stage.replaceChildren(el('p', { className: 'empty', textContent: 'Loading the player…' }));
  renderCode();
  renderConfig();

  let cld;
  try {
    cld = await loadPlayer();
  } catch (error) {
    stage.removeAttribute('aria-busy');
    const alert = el('p', { textContent: 'The player files did not load. Run npm run build, then reload.' });
    alert.setAttribute('role', 'alert');
    stage.replaceChildren(alert);
    setState('error', 'Not loaded');
    log('error', error);
    return;
  }
  if (run !== state.run) return;

  const nodes = [];
  if (delivery === 'npm') nodes.push(el('p', { className: 'stage-note', textContent: 'Mockup: the npm mode runs the classic script build; the code below is the npm code.' }));
  if (preset.layout === 'scroll') nodes.push(el('p', { className: 'stage-note', textContent: 'Scroll down in the stage to reach the player.' }));
  stage.replaceChildren(...nodes);
  for (const [index, player] of state.players.entries()) {
    const id = `player-${index + 1}`;
    const label = state.players.length > 1 ? `${preset.title} ${index + 1}` : preset.title;
    const media = el('div', { className: 'media' });
    const section = el('section', { className: 'player' });
    section.setAttribute('aria-label', label);
    section.append(media);
    if (state.players.length > 1) {
      // Each player shows a different setup: name it and show what differs, next to the player.
      const setup = setupOf(player, state.players);
      section.append(el('div', { className: 'setup' },
        el('h2', { className: 'setup-title', textContent: preset.players[index].label ?? LABELS[preset.id]?.[index] ?? `Player ${index + 1}` }),
        el('p', { className: 'setup-id mono', textContent: id }),
        setup ? highlighted(el('pre', { className: 'setup-code mono', tabIndex: 0 }), setup) : el('p', { className: 'setup-id', textContent: 'Same settings as the other players.' }),
      ));
    }
    stage.append(section);
    // Media events do not bubble: listen on the <video> itself (the element mode makes its own,
    // so a capturing listener on the wrapper sees those).
    const onMedia = (target, capture) => {
      for (const type of MEDIA_EVENTS) target.addEventListener(type, () => run === state.run && record(type, 'media', index), capture);
    };
    const listen = (instance) => {
      for (const type of PLAYER_EVENTS) instance.on?.(type, () => run === state.run && record(type, type === 'error' ? 'error' : 'player', index));
    };

    let instance;
    try {
      if (delivery === 'element') {
        const node = document.createElement('cld-video-player');
        node.id = id;
        for (const [name, value] of elementAttributes(player)) node.setAttribute(name, value);
        onMedia(media, true);
        media.append(node);
        instance = node.player;
        if (instance) listen(instance);
      } else {
        const video = el('video', { id, className: 'cld-video-player', controls: true, defaultMuted: true, playsInline: true });
        onMedia(video, false);
        media.append(video);
        // Listeners go on before source() and the calls, so the first events are in the list.
        instance = player.factory === 'player' ? await cld.player?.(id, player.options) : cld.videoPlayer?.(id, player.options);
        if (instance) listen(instance);
        if (player.source) instance?.source?.(player.source);
      }
      for (const [method, ...args] of player.calls ?? []) instance?.[method]?.(...args);
    } catch (error) {
      log('error', error);
    }
    if (instance) state.instances.push(instance);
  }
  stage.removeAttribute('aria-busy');
  if ($('state').dataset.state === 'loading') setState('ready', 'Running');
}

function go(presetId, delivery, edits = null, push = true) {
  const preset = presets.find((p) => p.id === presetId) ?? presets[0];
  const changed = preset.id !== state.preset.id;
  Object.assign(state, { preset, delivery, edits, broken: false, pick: changed ? 0 : state.pick });
  if (push) history.pushState(null, '', addressFor(preset.id, delivery, edits));
  renderHead();
  renderRail();
  renderDelivery();
  run();
  if (changed) $('title').focus();
}

// ---------- Head ----------

function renderHead() {
  const { preset } = state;
  document.title = `${preset.title} · Cloudinary Video Player v5 examples`;
  $('crumbs').textContent = `${preset.feature} / ${preset.id}`;
  $('title').textContent = preset.title;
  $('desc').textContent = DESCRIPTIONS[preset.id] ?? '';
  $('desc').hidden = !DESCRIPTIONS[preset.id];
  $('edited-tag').hidden = !state.edits;
  // Player picker: Code and Config show one player of a multi-player preset
  showPick();
  $('player-pick').replaceChildren(...preset.players.map((_, i) => el('option', { value: i, textContent: `player-${i + 1}` })));
  $('player-pick').value = String(state.pick);
}

// ---------- Code tab ----------

function renderCode() {
  const index = state.pick;
  highlight($('code'), snippet(`player-${index + 1}`, state.players[index] ?? state.preset.players[index], state.delivery));
}

// ---------- Events tab ----------

let eventsFrame = 0;
function scheduleEvents() {
  eventsFrame ||= requestAnimationFrame(() => {
    eventsFrame = 0;
    renderEvents();
  });
}

function renderEvents() {
  const { events } = state;
  $('badge-events').textContent = events.length;
  $('events-empty').hidden = events.length > 0;
  const span = Math.max(1000, ...events.map((e) => e.at)) * 1.05;
  const count = state.preset.players.length;
  const rows = [];
  for (let i = 0; i < count; i++) {
    const lane = el('div', { className: 'lane' });
    lane.setAttribute('role', 'img');
    const mine = events.filter((e) => e.index === i);
    lane.setAttribute('aria-label', `${mine.length} events on player ${i + 1}`);
    for (const e of mine) {
      const tick = el('span', { className: 'tick', title: `${e.name} · ${(e.at / 1000).toFixed(2)} s` });
      tick.dataset.group = e.group;
      tick.style.left = `${(e.at / span) * 100}%`;
      lane.append(tick);
    }
    rows.push(el('span', { className: 'lane-label mono', textContent: count > 1 ? `player-${i + 1}` : 'player' }), lane);
  }
  const axis = el('div', { className: 'axis' }, ...[0, 0.25, 0.5, 0.75, 1].map((f) => {
    const span2 = el('span', { textContent: `${((span * f) / 1000).toFixed(1)} s` });
    span2.style.left = `${f * 100}%`;
    return span2;
  }));
  $('lanes').replaceChildren(...rows, el('span'), axis);

  const byName = new Map();
  for (const e of events) {
    const key = `${e.name}|${e.group === 'media' ? 'media' : 'player'}`;
    const row = byName.get(key) ?? { name: e.name, source: e.group === 'media' ? '<video>' : 'player', count: 0, first: e.at, last: e.at };
    row.count++;
    row.last = e.at;
    byName.set(key, row);
  }
  const fmt = (ms) => `${(ms / 1000).toFixed(2)} s`;
  $('events-body').replaceChildren(...[...byName.values()].sort((a, b) => a.first - b.first).map((r) =>
    el('tr', {}, el('td', { className: 'mono', textContent: r.name }), el('td', { className: 'muted', textContent: r.source }),
      el('td', { className: 'num', textContent: r.count }), el('td', { className: 'num', textContent: fmt(r.first) }), el('td', { className: 'num', textContent: fmt(r.last) }))));
}

// ---------- Console tab ----------

function text(value) {
  if (value instanceof Error) return `${value.name}: ${value.message}`;
  if (typeof value === 'string') return value;
  try {
    return JSON.stringify(value);
  } catch {
    return String(value);
  }
}

function log(level, ...parts) {
  state.logs.push({ level, message: parts.map(text).join(' ').slice(0, 600), at: performance.now() - state.started });
  queueMicrotask(renderConsole);
}
for (const level of ['error', 'warn']) {
  const original = console[level].bind(console);
  console[level] = (...parts) => {
    log(level, ...parts);
    original(...parts);
  };
}
window.addEventListener('error', ({ error, message }) => log('error', error ?? message));
window.addEventListener('unhandledrejection', ({ reason }) => log('error', reason));

function renderConsole() {
  const { logs } = state;
  $('badge-console').textContent = logs.length;
  $('console-empty').hidden = logs.length > 0;
  $('console-list').replaceChildren(...logs.map((l) => {
    const li = el('li', {}, el('span', { className: 'at', textContent: `${(l.at / 1000).toFixed(2)} s` }), icon(l.level === 'error' ? 'error' : 'warning'), el('span', { className: 'message', textContent: l.message }));
    li.dataset.level = l.level;
    return li;
  }));
  const errors = logs.filter((l) => l.level === 'error').length;
  const warnings = logs.length - errors;
  const problems = $('status-problems');
  problems.replaceChildren(icon('error'), el('strong', { textContent: errors }), icon('warning'), el('strong', { textContent: warnings }));
  problems.dataset.errors = String(errors > 0);
  problems.dataset.warnings = String(warnings > 0);
  problems.setAttribute('aria-label', `${errors} errors, ${warnings} warnings. Open the console.`);
}

// ---------- Config tab ----------

function renderConfig() {
  const index = state.pick;
  const player = state.players[index] ?? state.preset.players[index];
  $('config-text').value = JSON.stringify(flatOf(player), null, 2);
  $('config-text').removeAttribute('aria-invalid');
  const errors = $('config-errors');
  errors.replaceChildren();
  delete errors.dataset.kind;
  if (state.broken) {
    errors.textContent = 'The edited options in the link are not valid. The preset runs with its own options.';
  } else if (player.calls?.length) {
    errors.dataset.kind = 'note';
    errors.textContent = `This preset also calls ${player.calls.map(([m]) => `${m}()`).join(', ')} after the factory. The calls are in the Code tab; they are not edited here.`;
  }
}

function runConfig() {
  const errors = $('config-errors');
  let flat;
  try {
    flat = JSON.parse($('config-text').value);
    if (typeof flat !== 'object' || flat === null || Array.isArray(flat)) throw new Error('Enter a JSON object.');
    if (typeof flat.cloudName !== 'string' || !/^[A-Za-z0-9_-]+$/.test(flat.cloudName)) throw new Error('Enter a cloud name in "cloudName": letters, digits, "-" and "_".');
  } catch (error) {
    delete errors.dataset.kind;
    errors.textContent = error instanceof SyntaxError ? `Not valid JSON: ${error.message}` : error.message;
    $('config-text').setAttribute('aria-invalid', 'true');
    return;
  }
  const edits = state.preset.players.map((p, i) => (i === state.pick ? flat : state.edits?.[i] ?? flatOf(p)));
  go(state.preset.id, state.delivery, edits);
  announce('Options applied. The player runs again.');
}

// ---------- Tabs ----------

// The player picker applies to Code and Config, for presets with more than one player.
function showPick() {
  const tab = document.querySelector('[role="tab"][aria-selected="true"]')?.id;
  const hide = state.preset.players.length < 2 || !['tab-code', 'tab-config'].includes(tab);
  $('player-pick').hidden = $('player-pick-field').hidden = hide;
}

const tabs = [...document.querySelectorAll('[role="tab"]')];
function selectTab(tab, focus = false) {
  for (const t of tabs) {
    const on = t === tab;
    t.setAttribute('aria-selected', String(on));
    t.tabIndex = on ? 0 : -1;
    $(t.getAttribute('aria-controls')).hidden = !on;
  }
  $('copy-code').hidden = tab.id !== 'tab-code';
  showPick();
  $('console-clear').hidden = tab.id !== 'tab-console';
  if (focus) tab.focus();
}
for (const tab of tabs) {
  tab.addEventListener('click', () => selectTab(tab));
  tab.addEventListener('keydown', (event) => {
    const i = tabs.indexOf(tab);
    const next = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: tabs.length - 1 }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    selectTab(tabs[(next + tabs.length) % tabs.length], true);
  });
}

// ---------- Theme ----------

function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;
  const light = theme === 'light';
  const button = $('theme');
  button.setAttribute('aria-pressed', String(light));
  button.dataset.icon = light ? 'moon' : 'sun';
  button.title = 'Light theme (T)';
  fillIcons(button.parentElement);
  try {
    localStorage.setItem(THEME_KEY, theme);
  } catch {}
}

// ---------- Misc ----------

function announce(message) {
  $('announcer').textContent = message;
}

async function copy(textValue, button, label) {
  const ok = await navigator.clipboard?.writeText(textValue).then(() => true, () => false);
  $('copy-status').textContent = ok ? 'Copied' : 'Copy failed';
  const span = button.querySelector('.label-wide') ?? button;
  if (span !== button) span.textContent = ok ? 'Copied' : 'Copy failed';
  else button.lastChild.textContent = ok ? 'Copied' : 'Copy failed';
  setTimeout(() => {
    if (span !== button) span.textContent = label;
    else button.lastChild.textContent = label;
  }, 2000);
}

function move(step) {
  const links = [...document.querySelectorAll('.preset')];
  const i = links.findIndex((a) => a.dataset.id === state.preset.id);
  const next = links[(i + step + links.length) % links.length];
  if (next) go(next.dataset.id, state.delivery);
}

// ---------- Wiring ----------

$('filter').addEventListener('input', renderRail);
$('filter').addEventListener('keydown', (event) => {
  if (event.key === 'ArrowDown') {
    event.preventDefault();
    document.querySelector('.preset')?.focus();
  } else if (event.key === 'Enter') {
    document.querySelector('.preset')?.click();
  } else if (event.key === 'Escape') {
    $('filter').value = '';
    renderRail();
  }
});
$('preset-list').addEventListener('keydown', (event) => {
  if (!['ArrowDown', 'ArrowUp'].includes(event.key)) return;
  const items = [...document.querySelectorAll('.group-toggle, .preset')].filter((n) => n.offsetParent);
  const i = items.indexOf(document.activeElement);
  if (i < 0) return;
  event.preventDefault();
  if (event.key === 'ArrowUp' && i === 0) return $('filter').focus();
  items[Math.min(items.length - 1, Math.max(0, i + (event.key === 'ArrowDown' ? 1 : -1)))].focus();
});
$('rail-toggle').addEventListener('click', () => setRail($('app').dataset.rail !== 'open'));
$('rail-close').addEventListener('click', () => {
  setRail(false);
  $('rail-toggle').focus();
});
$('rerun').addEventListener('click', run);
$('theme').addEventListener('click', () => applyTheme(document.documentElement.dataset.theme === 'light' ? 'dark' : 'light'));
$('copy-link').addEventListener('click', (event) => copy(location.href, event.currentTarget, 'Copy link'));
$('copy-code').addEventListener('click', (event) => copy($('code').textContent, event.currentTarget, 'Copy code'));
$('console-clear').addEventListener('click', () => {
  state.logs = [];
  renderConsole();
});
$('status-problems').addEventListener('click', () => selectTab($('tab-console'), true));
$('player-pick').addEventListener('change', (event) => {
  state.pick = Number(event.target.value);
  renderCode();
  renderConfig();
});
$('config-run').addEventListener('click', runConfig);
$('config-text').addEventListener('keydown', (event) => {
  if (event.key === 'Enter' && (event.metaKey || event.ctrlKey)) {
    event.preventDefault();
    runConfig();
  }
});
$('config-format').addEventListener('click', () => {
  try {
    $('config-text').value = JSON.stringify(JSON.parse($('config-text').value), null, 2);
  } catch {
    runConfig();
  }
});
$('config-reset').addEventListener('click', () => go(state.preset.id, state.delivery, null));
$('shortcuts-open').addEventListener('click', () => $('shortcuts').showModal());
$('shortcuts-close').addEventListener('click', () => $('shortcuts').close());
window.addEventListener('popstate', () => {
  const next = readAddress();
  go(next.preset.id, next.delivery, next.edits, false);
});
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && matchMedia('(max-width: 899px)').matches && $('app').dataset.rail === 'open') {
    setRail(false);
    $('rail-toggle').focus();
    return;
  }
  const typing = event.target.closest('input, textarea, select, [contenteditable], .player');
  if (typing || event.metaKey || event.ctrlKey || event.altKey || $('shortcuts').open) return;
  const actions = {
    '/': () => $('filter').focus(),
    '?': () => $('shortcuts').showModal(),
    '[': () => move(-1),
    ']': () => move(1),
    r: run,
    t: () => $('theme').click(),
  };
  const action = actions[event.key.toLowerCase()];
  if (!action) return;
  event.preventDefault();
  action();
});

// ---------- Start ----------

fillIcons();
if (matchMedia('(max-width: 899px)').matches) setRail(false);
applyTheme(document.documentElement.dataset.theme === 'light' ? 'light' : 'dark');
renderHead();
renderRail();
renderDelivery();
selectTab(tabs[0]);
window.examples.ready = run();
