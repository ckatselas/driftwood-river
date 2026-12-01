import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { viteSingleFile } from 'vite-plugin-singlefile';

// base './' makes the build work from any GitHub Pages sub-path
// (https://<user>.github.io/<repo>/) without extra configuration.
// Modes:
//   (default)  -> dist/          normal multi-file build for GitHub Pages
//   single     -> dist-single/   one self-contained index.html
//   level3/4   -> dist-levelN/   self-contained preview with that level unlocked
export default defineConfig(({ mode }) => {
  const preview = /^level(\d)$/.exec(mode);
  const single = mode === 'single' || !!preview;
  return {
    base: './',
    plugins: single ? [react(), viteSingleFile()] : [react()],
    define: { __START_LEVEL__: preview ? Number(preview[1]) : 0 },
    build: { outDir: preview ? 'dist-' + mode : single ? 'dist-single' : 'dist' },
  };
});
