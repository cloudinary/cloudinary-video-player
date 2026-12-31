#!/usr/bin/env node
// Netlify build: adds the redirects of the v4 demo pages to the examples site, and records the commit, so CI knows when
// the preview of a PR head is live.
import { copyFile, writeFile } from 'node:fs/promises';

const info = { commit: process.env.COMMIT_REF ?? 'local', builtAt: new Date().toISOString() };
await copyFile('examples/_redirects', 'examples/dist/_redirects');
await writeFile('examples/dist/build-info.json', `${JSON.stringify(info, null, 2)}\n`);
