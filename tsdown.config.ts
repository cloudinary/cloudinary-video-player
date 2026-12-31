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
    outputOptions: { chunkFileNames: 'chunks/[name]-[hash].js' },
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
