import { defineConfig, type UserConfig } from 'tsdown';

// Browser floor (plan.md): Safari/iOS 16.4, Chrome/Edge 111, Firefox 121.
const target = ['chrome111', 'firefox121', 'safari16.4'];

const common: UserConfig = {
  tsconfig: 'tsconfig.build.json',
  platform: 'browser',
  target,
  minify: true,
  report: false,
  outExtensions: () => ({ js: '.js', dts: '.d.ts' }),
  // Video.js 10 and the other dependencies go into our chunks: one pinned copy (contracts/distribution.md).
  // Types stay imports: the published .d.ts files carry only our own types.
  deps: { alwaysBundle: [/./], dts: { alwaysBundle: () => false, neverBundle: true } },
};

export default defineConfig([
  {
    ...common,
    name: 'esm',
    // `esm/*` are the modules the CDN loader imports by URL (R-09: unhashed); npm reaches them by `import()`.
    entry: { index: 'src/entries/index.ts', 'esm/player': 'src/player/index.ts', 'esm/poster': 'src/shell/poster-url.ts', 'esm/options': 'src/shell/read-options.ts', 'esm/report': 'src/core/options/validate.ts', 'esm/config': 'src/core/video-service.ts', 'esm/schedule': 'src/shell/schedule.ts', 'esm/playlist': 'src/shell/playlist.ts' },
    format: 'esm',
    outDir: 'dist',
    clean: true,
    dts: true,
    // One CSS file per lazy chunk, named after the chunk (@tsdown/css).
    css: { splitting: true, minify: true },
    outputOptions: {
      chunkFileNames: ({ name }) => (name === 'start' ? 'esm/start.js' : 'chunks/[name]-[hash].js'),
      // The options, the poster and all that they import in one file: the poster request waits for one round trip, not
      // three. The loader asks for it by URL. The npm entry must not import from it (test/unit/npm-entry.test.ts).
      codeSplitting: { groups: [{ name: 'start', test: /\/src\/shell\/(read-options|poster-url)\.ts$/ }] },
    },
  },
  {
    ...common,
    name: 'cdn',
    entry: { 'player.min': 'src/entries/cdn-loader.ts' },
    format: 'iife',
    outDir: 'dist',
    clean: false,
    dts: false,
    css: { fileName: 'player.min.css', minify: true },
    outputOptions: { entryFileNames: '[name].js' },
  },
]);
