# Roadmap

This roadmap follows the project's architecture document. It is intentionally
incremental: ship the smallest useful thing, keep it local-first, expand.

Dates are not promised — this is a community project. Ordering reflects
dependency and value.

## ✅ Phase 1 — MVP (v0.1.0) — DONE

The usable core, all local.

- ChatGPT support (manual capture).
- "Save to Memory" floating button.
- Keyboard shortcut (Ctrl/Cmd+Shift+M) for selection save.
- IndexedDB storage (`memories`, `projects`, `meta`).
- Memory explorer popup: list, keyword search, projects, pin, delete.
- JSON export / import (backup + manual sync).
- Headless runtime test suite + manifest validation.

## 🔜 Phase 2 — On-device semantic search

Make retrieval smart, still 100% local.

- On-device embeddings via `transformers.js` (e.g. `all-MiniLM-L6-v2`),
  running in a Web Worker.
- Vector storage + brute-force cosine search (exact, simple) for the typical
  corpus size.
- Hybrid retrieval (keyword + vector) in the explorer.
- Embedding backlog processed on idle (chunked, resumable for MV3).

## 🧭 Phase 3 — More platforms

Grow coverage via the adapter plugin surface.

- Claude, Gemini, Grok, Perplexity adapters.
- Per-site capture toggles.
- Community adapter contribution guide hardening.

## 🕸 Phase 4 — Organization & retrieval depth

- Knowledge graph (memories ↔ projects ↔ topics) and related-memory browse.
- Automatic memory extraction (heuristics + optional small local model) with a
  user confirmation queue.
- Ranking / lifecycle: archive and soft-forget low-value memories.

## 🔐 Phase 5 — Optional injection & hardening

- Opt-in memory injection into prompts, with injection fencing.
- Confirmation gate for non-`user-stated` memories before they become
  injectable.
- At-rest encryption for export (and optionally the live store).

## 🌐 Later / maybe

- HNSW ANN index for very large libraries (100k+).
- Firefox port (MV3 differences).
- Encrypted file-based sync between the user's own devices.

## Non-goals

- No backend, cloud storage, accounts, subscriptions, or telemetry — ever.
- No selling or transmitting user data.

See [CHANGELOG.md](CHANGELOG.md) for what has actually shipped.
