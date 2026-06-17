# Changelog

All notable changes to this project are documented here.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

_Nothing yet._

## [0.1.0] — 2026-06-17

First public MVP. Local-first memory for ChatGPT.

### Added
- ChatGPT support with a floating **"Save to Memory"** button (saves the
  current text selection, or falls back to the latest message turn).
- **Keyboard shortcut** Ctrl+Shift+M (Cmd+Shift+M on Mac) to save the current
  selection instantly; shows "Select text first." when nothing is selected.
- **IndexedDB storage** (`uaml` database) with `memories`, `projects`, and
  `meta` stores, plus versioned migrations.
- **Memory explorer** popup: list, keyword search (case-insensitive, multi-term
  AND), project filter, pin, delete.
- **Projects**: create, assign memories, filter by project.
- **JSON export / import** with merge and replace modes; structural validation
  of imported files.
- Input **sanitization** (control + zero-width character stripping, whitespace
  collapse, 4000-char cap) and **provenance/trust tiers** on every memory.
- Headless **runtime test suite** (storage via fake-indexeddb, ChatGPT adapter
  via jsdom) and **manifest validation**.
- Documentation: README, QA checklist, architecture-aligned module layout.

### Security
- Least-privilege manifest: `storage` permission and one `commands` shortcut;
  content script scoped to ChatGPT only. No network calls, no telemetry.

### Known limitations
- Extension icon is an SVG; some Chromium builds do not render SVG toolbar
  icons (functionality unaffected). PNG icons planned.
- ChatGPT only. No embeddings, semantic search, knowledge graph, or injection
  yet — see [ROADMAP.md](ROADMAP.md).

[Unreleased]: https://github.com/OWNER/universal-ai-memory/compare/v0.1.0...HEAD
[0.1.0]: https://github.com/OWNER/universal-ai-memory/releases/tag/v0.1.0
