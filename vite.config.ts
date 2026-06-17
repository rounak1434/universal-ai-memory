import { defineConfig } from 'vite';
import { crx } from '@crxjs/vite-plugin';
import manifest from './src/manifest.config';

// Build system: Vite bundles each entrypoint; @crxjs wires up the MV3
// manifest, HMR for content scripts, and the popup. Output -> dist/,
// which is the unpacked extension you load via chrome://extensions.
export default defineConfig({
  plugins: [crx({ manifest })],
  build: {
    target: 'esnext',
    sourcemap: true,
  },
  server: {
    port: 5173,
    strictPort: true,
    hmr: { port: 5173 },
  },
});
