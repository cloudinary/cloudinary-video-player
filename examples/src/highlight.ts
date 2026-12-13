import { el } from './dom.ts';

// Syntax colors for the code blocks (Monokai, workbench.css): a small tokenizer that appends text nodes and spans.
// Nothing is parsed as markup.
const TOKENS = new RegExp(
  [
    String.raw`(?<comment>\/\/.*|<!--[\s\S]*?-->)`,
    String.raw`(?<string>"(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'|` + '`[^`]*`)',
    String.raw`(?<keyword>\b(?:const|let|import|from|await|new|function|return)\b|(?<=<\/?)[a-z][\w-]*)`,
    String.raw`(?<key>\b[A-Za-z_$][\w$-]*(?=\s*[:=](?!:)))`,
    String.raw`(?<number>\b\d+(?:\.\d+)?\b|\b(?:true|false|null)\b)`,
  ].join('|'),
  'g',
);

/** Replaces the content of `node` with `text`, colored. Returns `node`. */
export const highlight = <T extends HTMLElement>(node: T, text: string): T => {
  node.replaceChildren();
  let last = 0;
  for (const match of text.matchAll(TOKENS)) {
    const groups = match.groups ?? {};
    let type = Object.keys(groups).find((name) => groups[name] !== undefined);
    const end = match.index + match[0].length;
    // A quoted string followed by a colon is an object key (JSON style)
    if (type === 'string' && /^\s*:/.test(text.slice(end))) type = 'key';
    node.append(text.slice(last, match.index), el('span', { className: `tok-${type}`, textContent: match[0] }));
    last = end;
  }
  node.append(text.slice(last));
  return node;
};
