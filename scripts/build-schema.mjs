#!/usr/bin/env node
// Generates schema.json (committed, FR-007) and the option reference docs/v5/options.md (T117) from the single options
// definition. `--check` fails when a committed file differs from a fresh run (drift).
import { readFile, writeFile } from 'node:fs/promises';
import { createGenerator } from 'ts-json-schema-generator';

const OUT = 'schema.json';
const DOCS = 'docs/v5/options.md';
const schema = createGenerator({
  path: 'src/core/options/types.ts',
  tsconfig: 'tsconfig.schema.json',
  type: 'PlayerOptions',
  functions: 'hide',
}).createSchema('PlayerOptions');
// Unknown top-level options are reported in debug mode, not rejected (contracts/options.md).
schema.definitions.PlayerOptions.additionalProperties = true;
const json = `${JSON.stringify(schema, null, 2)}\n`;

// One row per option: name, type, default, description. Nested objects link to the schema.
const cell = (text) => String(text).replaceAll('|', '\\|').replaceAll('\n', ' ');
const typeOf = (spec) =>
  spec.$ref ? spec.$ref.split('/').pop() : spec.enum ? spec.enum.map((value) => JSON.stringify(value)).join(' | ') : [spec.type ?? 'any'].flat().join(' | ');
const rows = Object.entries(schema.definitions.PlayerOptions.properties).map(
  ([name, spec]) => `| \`${name}\` | ${cell(typeOf(spec))} | ${'default' in spec ? `\`${cell(JSON.stringify(spec.default))}\`` : ''} | ${cell(spec.description ?? '')} |`,
);
const docs = `# Player options

Generated from \`schema.json\` by \`npm run schema\`: do not edit. The nested types are in [schema.json](../../schema.json).
For v4 names, see the [migration guide](MIGRATION.md).

| Option | Type | Default | Description |
| --- | --- | --- | --- |
${rows.join('\n')}
`;

const outputs = { [OUT]: json, [DOCS]: docs };
if (process.argv.includes('--check')) {
  for (const [file, content] of Object.entries(outputs)) {
    const committed = await readFile(file, 'utf8').catch(() => '');
    if (committed !== content) {
      console.error(`${file} is out of date. Run \`npm run schema\` and commit the result.`);
      process.exit(1);
    }
  }
} else {
  for (const [file, content] of Object.entries(outputs)) await writeFile(file, content);
}
