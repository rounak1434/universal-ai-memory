# Security Policy

## Supported versions

The project is pre-1.0. Security fixes target the latest `main` and the most
recent tagged release.

| Version | Supported |
|---|---|
| 0.1.x | ✅ |
| < 0.1 | ❌ |

## Reporting a vulnerability

**Do not open a public issue for security vulnerabilities.**

Please report privately via GitHub's **"Report a vulnerability"** (Security →
Advisories) on this repository. Include:

- A description of the issue and its impact.
- Steps to reproduce (a minimal example helps).
- Affected version / commit.

We aim to acknowledge within a few days and to coordinate a fix and disclosure
timeline with you. Credit is given to reporters unless you prefer to remain
anonymous.

## Threat model

This extension reads content from AI platform pages (currently ChatGPT) and
stores it locally. The page is treated as **untrusted input**. The main risks
and the mitigations in place:

### Prompt injection & memory poisoning
- Every memory records **provenance** and a **trust tier**
  (`user-stated` > `assistant-stated` > `page-derived` > `manual`).
- Captured text is **sanitized** before storage: control characters and
  zero-width characters are stripped, whitespace collapsed, length capped.
- The MVP only stores what the user explicitly saves (button / shortcut). It
  does not auto-inject memories back into prompts, which removes the
  capture→inject feedback loop entirely for Phase 1.

### Malicious websites
- The content script is **scoped to ChatGPT only** — no `<all_urls>`.
- Permissions are **least-privilege**: `storage` plus one `commands` shortcut.
  No `tabs`, no host permissions beyond the content-script match.
- No remote code execution; no `eval`; MV3 CSP applies.

### Data corruption / hostile imports
- Imported JSON is **validated structurally** before any write, and a
  newer-than-supported schema is rejected.
- Replace-mode import requires explicit user confirmation.

### Privacy
- **No network requests.** No telemetry, no accounts, no analytics.
- Data is local to the browser profile and leaves only via user-initiated
  Export.

## Scope notes

Phase 2 features (on-device embeddings, semantic search, optional memory
injection) will expand this threat model. Injection fencing and a
confirmation gate for non-`user-stated` memories are planned before any
auto-injection ships. See [ROADMAP.md](ROADMAP.md).
