import { byId, el, icon } from './dom.ts';

// The Events and Console tabs: what the players did in the current run.

export interface RecordedEvent {
  name: string;
  /** `media`: an event of the <video>; `player`: a player event; `gtag`: a Google Analytics hit. */
  source: 'media' | 'player' | 'gtag';
  /** The player, from 0. */
  index: number;
  /** Milliseconds after the run started. */
  at: number;
}

export interface LogEntry {
  level: 'error' | 'warn';
  message: string;
  at: number;
}

const seconds = (ms: number, digits = 2): string => `${(ms / 1000).toFixed(digits)} s`;

/** A lane per player with a tick per event, and a table of the events by name. */
export const renderEvents = (events: RecordedEvent[], players: number): void => {
  byId('badge-events').textContent = String(events.length);
  byId('events-empty').hidden = events.length > 0;
  const span = Math.max(1000, ...events.map((event) => event.at)) * 1.05;
  const rows: HTMLElement[] = [];
  for (let index = 0; index < players; index++) {
    const mine = events.filter((event) => event.index === index);
    const lane = el('div', { className: 'lane', role: 'img', ariaLabel: `${mine.length} events on player ${index + 1}` });
    for (const event of mine) {
      const tick = el('span', { className: 'tick', title: `${event.name} · ${seconds(event.at)}`, dataset: { group: event.source } });
      tick.style.left = `${(event.at / span) * 100}%`;
      lane.append(tick);
    }
    rows.push(el('span', { className: 'lane-label mono', textContent: players > 1 ? `player-${index + 1}` : 'player' }), lane);
  }
  const axis = el(
    'div',
    { className: 'axis' },
    ...[0, 0.25, 0.5, 0.75, 1].map((fraction) => {
      const label = el('span', { textContent: seconds(span * fraction, 1) });
      label.style.left = `${fraction * 100}%`;
      return label;
    }),
  );
  byId('lanes').replaceChildren(...rows, el('span'), axis);

  const byName = new Map<string, { name: string; source: string; count: number; first: number; last: number }>();
  for (const event of events) {
    const key = `${event.name}|${event.source}`;
    const row = byName.get(key) ?? { name: event.name, source: event.source === 'media' ? '<video>' : event.source, count: 0, first: event.at, last: event.at };
    row.count++;
    row.last = event.at;
    byName.set(key, row);
  }
  byId('events-body').replaceChildren(
    ...[...byName.values()]
      .sort((a, b) => a.first - b.first)
      .map((row) =>
        el(
          'tr',
          {},
          el('td', { className: 'mono', textContent: row.name }),
          el('td', { className: 'muted', textContent: row.source }),
          el('td', { className: 'num', textContent: String(row.count) }),
          el('td', { className: 'num', textContent: seconds(row.first) }),
          el('td', { className: 'num', textContent: seconds(row.last) }),
        ),
      ),
  );
};

/** The errors and warnings, and their count in the status bar. */
export const renderConsole = (logs: LogEntry[]): void => {
  byId('badge-console').textContent = String(logs.length);
  byId('console-empty').hidden = logs.length > 0;
  byId('console-list').replaceChildren(
    ...logs.map((entry) =>
      el(
        'li',
        { dataset: { level: entry.level } },
        el('span', { className: 'at', textContent: seconds(entry.at) }),
        icon(entry.level === 'error' ? 'error' : 'warning'),
        el('span', { className: 'message', textContent: entry.message }),
      ),
    ),
  );
  const errors = logs.filter((entry) => entry.level === 'error').length;
  const warnings = logs.length - errors;
  const problems = byId('status-problems');
  // The words are for screen readers: the name is the visible text (axe label-content-name-mismatch)
  const hidden = (text: string): HTMLElement => el('span', { className: 'visually-hidden', textContent: text });
  problems.replaceChildren(
    icon('error'),
    el('strong', { textContent: String(errors) }),
    hidden(' errors, '),
    icon('warning'),
    el('strong', { textContent: String(warnings) }),
    hidden(' warnings. Open the console.'),
  );
  problems.dataset.errors = String(errors > 0);
  problems.dataset.warnings = String(warnings > 0);
};

/** A console argument as one line of text. */
export const asText = (value: unknown): string => {
  if (value instanceof Error) return `${value.name}: ${value.message}`;
  if (typeof value === 'string') return value;
  try {
    return JSON.stringify(value);
  } catch {
    return String(value);
  }
};
