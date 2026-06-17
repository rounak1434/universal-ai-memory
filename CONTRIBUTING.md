# Contributing to Universal AI Memory Layer

Thanks for your interest! This project is local-first and privacy-first by
design — contributions should preserve those guarantees.

## Ground rules

1. **No backend, no cloud, no accounts, no telemetry.** Any change that sends
   user data off the device will be rejected. The only network call permitted
   is a one-time, opt-in model download in a future phase.
2. **Least privilege.** Do not add permissions or broaden host matches without
   a strong justification in the PR.
3. **Keep `core/` pure.** Code in `src/core/` must not import `chrome.*`, touch
   the DOM, or hit IndexedDB. That keeps it testable and portable.
4. **Don't duplicate the write path.** All persistence goes through the storage
   repositories; capture funnels through `createMemory`.

## Getting started

```bash
git clone <your-fork-url>
cd universal-ai-memory
npm install
npm run dev          # Vite + HMR
```

Load the unpacked extension from `dist/` (run `npm run build` first) via
`chrome://extensions` → Developer mode → Load unpacked.

## Before you open a PR

```bash
npm run build        # must exit 0 (tsc strict + vite build)
npm test             # must pass (runtime + manifest checks)
```

- TypeScript is `strict`; no `any` escapes without justification.
- Match the surrounding code style (no formatter is enforced; keep it tidy).
- Update docs when behavior changes: `README.md`, `docs/QA-PHASE-1.md`,
  and `CHANGELOG.md` (under "Unreleased").

## Project layout

```
src/
├─ core/        Pure logic (types, ids, capture). No chrome.*/DOM.
├─ storage/     IndexedDB abstraction + repositories + export/import.
├─ adapters/    Per-platform DOM capture (the plugin surface).
├─ content/     Content script (page origin).
├─ background/  Service worker (write path, commands).
├─ messaging/   Typed messages between contexts.
└─ popup/       Memory explorer UI (extension origin).
tests/          Headless runtime harnesses + manifest validation.
docs/           QA checklist and design notes.
```

## Adding a platform adapter (the most-wanted contribution)

1. Implement `PlatformAdapter` from
   [`src/adapters/adapter.ts`](src/adapters/adapter.ts). Use
   [`src/adapters/chatgpt.ts`](src/adapters/chatgpt.ts) as the reference.
2. Register it in the `ADAPTERS` array in
   [`src/content/content-script.ts`](src/content/content-script.ts).
3. Add the host match pattern to `content_scripts` in
   [`src/manifest.config.ts`](src/manifest.config.ts).
4. Add adapter tests to `tests/runtime-adapter.test.ts` (jsdom).
5. Keep all DOM-fragile selectors **inside the adapter** so breakage is
   isolated and degrades gracefully rather than crashing.

## Commit & PR conventions

- Small, focused PRs. One concern per PR.
- Write a clear description: what changed, why, how you tested.
- Reference any related issue (`Closes #123`).
- The PR template will prompt you for the build/test checklist.

## Reporting bugs / requesting features

Use the issue templates. For anything security-related, follow
[SECURITY.md](SECURITY.md) instead of opening a public issue.

## License

By contributing you agree your work is licensed under the project's
[MIT License](LICENSE).
