import { defineManifest } from '@crxjs/vite-plugin';
import pkg from '../package.json';

/**
 * Manifest V3 — single source of truth for the extension definition.
 *
 * Least-privilege by design (security model §10.3):
 *  - host_permissions limited to ChatGPT only (MVP scope).
 *  - `storage` for tiny flags; IndexedDB needs no permission.
 *  - No remote code, no <all_urls>, no broad scopes.
 */
export default defineManifest({
  manifest_version: 3,
  name: 'Universal AI Memory Layer',
  version: pkg.version,
  description: pkg.description,
  icons: {
    16: 'icons/icon-16.png',
    32: 'icons/icon-32.png',
    48: 'icons/icon-48.png',
    128: 'icons/icon-128.png',
  },
  action: {
    default_popup: 'src/popup/index.html',
    default_title: 'Universal AI Memory',
    default_icon: {
      16: 'icons/icon-16.png',
      32: 'icons/icon-32.png',
      48: 'icons/icon-48.png',
      128: 'icons/icon-128.png',
    },
  },
  background: {
    service_worker: 'src/background/service-worker.ts',
    type: 'module',
  },
  content_scripts: [
    {
      matches: ['https://chatgpt.com/*', 'https://chat.openai.com/*'],
      js: ['src/content/content-script.ts'],
      run_at: 'document_idle',
    },
  ],
  permissions: ['storage'],
  commands: {
    'save-selection': {
      suggested_key: {
        default: 'Ctrl+Shift+M',
        mac: 'Command+Shift+M',
      },
      description: 'Save selected text to memory',
    },
  },
});
