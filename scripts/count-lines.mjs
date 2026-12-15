#!/usr/bin/env node
// SC-008: the player's own source is at most half of v4's (about 11,700 lines). Counts TypeScript code lines in src/
// (no blank or comment lines; styles are not counted) and fails over the budget.
import { readdir, readFile } from 'node:fs/promises';

const BUDGET = 5850;
const files = (await readdir('src', { recursive: true })).filter((file) => file.endsWith('.ts'));
let lines = 0;
for (const file of files) {
  const text = await readFile(`src/${file}`, 'utf8');
  lines += text.split('\n').filter((line) => !/^\s*($|\/\/|\/?\*)/.test(line)).length;
}
console.log(`${lines} code lines in ${files.length} files (budget ${BUDGET})`);
if (lines > BUDGET) process.exit(1);
