import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { viteSingleFile } from 'vite-plugin-singlefile';

// base './' makes the build work from any GitHub Pages sub-path
// (https://<user>.github.io/<repo>/) without extra configuration.
// Modes:
//   (default)  -> dist/          normal multi-file build for GitHub Pages
//   single     -> dist-single/   one self-contained index.html
//   level3     -> dist-level3/   self-contained preview with Level 3 unlocked
export default defineConfig(({ mode }) => {
  const single = mode === 'single' || mode === 'level3';
  return {
    base: './',
    plugins: single ? [react(), viteSingleFile()] : [react()],
    define: { __START_LEVEL__: mode === 'level3' ? 3 : 0 },
    build: { outDir: mode === 'level3' ? 'dist-level3' : single ? 'dist-single' : 'dist' },
  };
});
