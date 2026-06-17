# 🧠 Universal AI Memory Layer

> Persistent memory across AI platforms — **100% local, 100% private.**

[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)
[![Manifest V3](https://img.shields.io/badge/Manifest-V3-blue.svg)](src/manifest.config.ts)
[![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178c6.svg)](tsconfig.json)
[![Local-first](https://img.shields.io/badge/storage-IndexedDB-orange.svg)](src/storage)
[![Status](https://img.shields.io/badge/status-MVP%20v0.1.0-brightgreen.svg)](CHANGELOG.md)

A **local-first** browser extension that gives you persistent memory across AI
platforms. Everything runs on your device — **no backend, no cloud, no
accounts, no subscriptions**. Your data lives in your browser's IndexedDB and
never leaves it unless *you* export it.

## Why

AI chats forget everything between sessions. You re-explain your stack, your
preferences, your projects — over and over. Cloud "memory" features lock your
data in a vendor's servers. This extension keeps a memory that is **yours**:
on your machine, in your control, portable as a single JSON file, open source
end to end.

> **MVP status (Phase 1):** ChatGPT support, manual "Save to Memory" button,
> a memory explorer with search + projects, and JSON export/import.
> Embeddings, semantic search, knowledge graph, and other platforms are
> future phases (see the architecture document).

## Features (MVP)

- 💾 **Manual capture** — a "Save to Memory" button on ChatGPT saves your
  current text selection (or the latest message) to local storage.
- ⌨️ **Keyboard shortcut** — select text, press **Ctrl+Shift+M**
  (**Cmd+Shift+M** on Mac) to save it instantly, no clicking. With no
  selection it tells you "Select text first." Rebind at
  `chrome://extensions/shortcuts`.
- 🗂 **Projects** — group memories under named projects.
- 🔎 **Search** — instant keyword search across all memories.
- 📌 **Pin** important memories.
- ⬇️ **Export / ⬆️ Import** — portable JSON backup. This is your backup *and*
  your "sync" (move the file between machines yourself).

## Architecture (where things live)

```
src/
├─ core/        Pure logic — no chrome.* / no DOM. Types, id gen, capture.
├─ storage/     IndexedDB abstraction + repositories + export/import.
├─ adapters/    Per-platform DOM capture (plugin surface). chatgpt.ts.
├─ content/     Content script: injects the Save button, talks to the SW.
├─ background/  Service worker: write path for captured memories.
├─ messaging/   Typed messages between content script and service worker.
└─ popup/       Memory explorer UI (reads/writes IndexedDB directly).
```

Content scripts run in the **page origin** and cannot access the extension's
IndexedDB, so they message the service worker. The popup runs in the
**extension origin** and uses the storage layer directly.

## Browser support

| Browser | Status |
|---|---|
| Chrome (latest) | ✅ Primary target |
| Edge (Chromium) | ✅ Supported |
| Brave | ✅ Supported |
| Chromium | ✅ Supported |
| Firefox | ⛔ Not yet (MV3 differences — see [ROADMAP](ROADMAP.md)) |

## Develop

```bash
npm install
npm run dev      # Vite dev server with HMR
npm run build    # type-check + production build into dist/
npm test         # runtime tests (storage + adapter) + manifest validation
```

## Testing

The MVP is verified by a headless runtime suite that executes the **real**
source modules — storage against `fake-indexeddb`, the ChatGPT adapter against
`jsdom`, plus static manifest validation. Run `npm test` (all checks must pass).
For in-browser validation before release, follow [docs/QA-PHASE-1.md](docs/QA-PHASE-1.md).

## Load the extension

1. `npm run build`
2. Open `chrome://extensions`, enable **Developer mode**.
3. **Load unpacked** → select the `dist/` folder.
4. Open ChatGPT, select some text, click **💾 Save to Memory** (or press
   **Ctrl+Shift+M** / **Cmd+Shift+M**).
5. Click the extension icon to open the memory explorer.

## Privacy

- **No network calls.** The extension never phones home. Verify it yourself in
  DevTools → Network for any of its contexts.
- **No accounts, no telemetry, no tracking.**
- **Least privilege.** Only the `storage` permission and a content script
  scoped to ChatGPT. No broad host access.
- Your data leaves your machine **only** when you click **Export**.

See [SECURITY.md](SECURITY.md) for the threat model and how to report issues.

## Contributing

Contributions welcome — especially new platform adapters. Start with
[CONTRIBUTING.md](CONTRIBUTING.md). The adapter plugin contract lives in
[src/adapters/adapter.ts](src/adapters/adapter.ts); ChatGPT is the reference
implementation.

## Roadmap

This is the Phase 1 MVP. Semantic search, knowledge graph, and more platforms
are planned — see [ROADMAP.md](ROADMAP.md). Changes are tracked in
[CHANGELOG.md](CHANGELOG.md).

## License

[MIT](LICENSE) © Universal AI Memory Layer contributors
