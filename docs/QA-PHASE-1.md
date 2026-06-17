# Phase 1 MVP — QA Checklist (Real Chrome Validation)

**Purpose:** Validate the Phase 1 MVP in a real Chrome installation before any
Phase 2 work begins. Phase 1 code is frozen; this document is the gate.

**Scope under test (and only this):** ChatGPT capture via a manual "Save to
Memory" button, IndexedDB storage (`uaml`), the popup memory explorer
(list / search / projects / pin / delete), and JSON export/import.

**Out of scope (do not test, not built):** Claude/other platforms, embeddings,
semantic search, knowledge graph, local LLM, cloud sync.

**Pre-req build state (already verified by `npm test`, 54/54):**
storage engine, search, projects, export/import, and the ChatGPT adapter logic
pass in Node. This checklist covers what Node could NOT verify: real Chrome
loading, the popup window, and live `chatgpt.com` DOM.

---

## 0. Setup

```bash
cd universal-ai-memory
npm install
npm run build          # must exit 0; produces dist/
```

1. Open `chrome://extensions`.
2. Toggle **Developer mode** ON (top-right).
3. Click **Load unpacked** → select the `dist/` folder.
4. Confirm the card shows **Universal AI Memory Layer** with **no errors**.

> If you change source, re-run `npm run build` and click the **reload** (↻)
> icon on the extension card. `npm run dev` gives HMR for faster iteration.

---

## 1. Manual Testing Checklist

Mark each: ☐ Pass ☐ Fail ☐ Blocked. Record Chrome version + OS at the top.

### A. Installation & manifest
- [ ] Extension loads with no red "Errors" button on the card.
- [ ] Clicking **Errors** (if present) shows an empty list.
- [ ] `chrome://extensions` → **service worker** link is present and clickable.
- [ ] Clicking **service worker** opens DevTools with no uncaught exceptions.
- [ ] Extension icon appears in the toolbar (see Browser Compat re: SVG icon).

### B. Popup opens
- [ ] Click the toolbar icon → popup opens at ~380px wide.
- [ ] Header shows "🧠 Memory", **Export**, **Import** buttons.
- [ ] Search box, project filter dropdown, "+ New project" are visible.
- [ ] Empty state reads "No memories yet. Save some from ChatGPT!".
- [ ] Footer reads "Local-first · no cloud · your data stays here".
- [ ] Popup DevTools (right-click popup → Inspect) shows no console errors.

### C. ChatGPT capture — selection path
- [ ] Open `https://chatgpt.com` (logged in or logged out landing is fine).
- [ ] A green "💾 Save to Memory" button is fixed at bottom-right.
- [ ] Select some text on the page.
- [ ] Click "💾 Save to Memory" → a toast shows `Saved: "<preview>…"`.
- [ ] Open the popup → the saved memory appears as a card with the text.
- [ ] Card badges show type `note`, platform `chatgpt`, `No project`, a date.

### D. ChatGPT capture — latest-turn fallback
- [ ] Start/open a chat with at least one message.
- [ ] Click "💾 Save to Memory" with **nothing selected**.
- [ ] Toast confirms a save; popup shows the latest message text.
- [ ] (If saved from a user message → trust user-stated; assistant message →
      assistant-stated. Trust isn't shown in UI yet; verify via DevTools §6.)

### E. Capture — nothing to save
- [ ] On a blank ChatGPT page with no messages and no selection, click Save.
- [ ] Toast shows the error style (red) "Nothing to save…".
- [ ] No memory is added (confirm in popup).

### E2. Keyboard shortcut (Ctrl+Shift+M / Cmd+Shift+M)
- [ ] On ChatGPT, select text → press the shortcut → toast `Saved: "…"`.
- [ ] Saved memory appears in popup, trust `user-stated` (verify via §6).
- [ ] On ChatGPT with NO selection → press shortcut → red toast "Select text
      first." and NO memory created.
- [ ] Shortcut on a non-ChatGPT page → nothing happens, no error (no content
      script there; SW catches the failed sendMessage).
- [ ] `chrome://extensions/shortcuts` lists "Save selected text to memory"
      bound to Ctrl+Shift+M (Cmd+Shift+M on Mac).
- [ ] Rebinding the shortcut there works and the new key fires the save.
- [ ] Shortcut and floating button both still work independently.

### F. Search
- [ ] With ≥3 memories saved, type a word present in one → list narrows to it.
- [ ] Search is case-insensitive (`SQLITE` finds `sqlite`).
- [ ] Multiple terms require ALL to match (AND).
- [ ] Clearing the search box restores the full list.
- [ ] A nonsense query yields "No memories yet…" empty list, stats "0 shown".

### G. Projects
- [ ] Click "+ New project" → prompt → enter a name → project is created.
- [ ] Project filter dropdown now lists the new project.
- [ ] On a memory card, change its project dropdown → reopen popup → it persists.
- [ ] Filter dropdown → select the project → only its memories show.
- [ ] Filter → "No project" → only unassigned memories show.
- [ ] Filter → "All projects" → everything shows.
- [ ] Stats line updates: "N shown · M projects".

### H. Pin
- [ ] Click "☆ Pin" on a card → button becomes "★ Pinned", border highlights.
- [ ] Pinned memories sort to the top of the list.
- [ ] Click "★ Pinned" again → unpins; sort order returns to newest-first.

### I. Delete
- [ ] Click "Delete" → confirm dialog appears.
- [ ] Confirm → card disappears; stays gone after reopening popup.
- [ ] Cancel → memory remains.

### J. Export JSON
- [ ] Click **Export** → a file `uaml-backup-YYYY-MM-DD.json` downloads.
- [ ] Open the file → valid JSON with `app: "universal-ai-memory"`,
      `schemaVersion: 1`, `memories[]`, `projects[]`.
- [ ] Memory/project counts in the file match what the popup shows.

### K. Import JSON — merge
- [ ] Click **Import** → choose a previously exported file.
- [ ] Dialog: **OK = MERGE**. Click OK.
- [ ] Alert reports counts; importing the same file twice does NOT duplicate.

### L. Import JSON — replace
- [ ] Save a NEW memory not in the backup file.
- [ ] Import the backup → choose **Cancel = REPLACE**.
- [ ] The new memory is gone; only the file's contents remain.

### M. Import JSON — bad input
- [ ] Import a non-JSON file (e.g. a `.txt`) → alert "File is not valid JSON."
- [ ] Import a JSON file that isn't ours (`{"a":1}`) → alert "not a Universal
      AI Memory backup."
- [ ] No data is lost or corrupted after a rejected import.

### N. Persistence
- [ ] Save memories, close the popup, reopen → data persists.
- [ ] Close all Chrome windows, reopen Chrome, open popup → data persists.
- [ ] Reload the extension on `chrome://extensions` → data persists.

---

## 2. Expected Behavior — Per Feature

| Feature | Trigger | Expected result | Storage effect |
|---|---|---|---|
| Save (selection) | Select text + click button | Toast `Saved: "…"`; trust `user-stated` | 1 row in `memories` |
| Save (fallback) | No selection + click button | Saves latest turn; trust by role | 1 row in `memories` |
| Shortcut save | Select text + Ctrl/Cmd+Shift+M | Toast `Saved: "…"`; trust `user-stated` | 1 row in `memories` |
| Shortcut (no sel) | Shortcut, nothing selected | Red toast "Select text first." | No write |
| Shortcut (off-site) | Shortcut on unsupported page | No-op, no error | No write |
| Save (empty) | Nothing selectable | Red toast "Nothing to save…" | No write |
| Sanitization | Text w/ control/zero-width chars | Stored text stripped + whitespace collapsed | Clean text stored |
| Length cap | Text > 4000 chars | Stored text truncated to 4000 | Capped text stored |
| Search | Type in search box (180ms debounce) | List filters; AND across terms; case-insensitive | Read-only |
| New project | "+ New project" + name | Project created, appears in filters/dropdowns | 1 row in `projects` |
| Assign project | Card project dropdown change | Memory `projectId` updated, persists | `memories` row updated |
| Pin | Pin button | Toggles pin; pinned sort first | `memories` row updated |
| Delete | Delete + confirm | Hard delete (removed from store) | `memories` row removed |
| Export | Export button | Downloads `uaml-backup-<date>.json` | Read-only |
| Import merge | Import → OK | Upserts by id; no dupes for same id | `memories`/`projects` upserted |
| Import replace | Import → Cancel | Wipes stores, then imports | Stores cleared + repopulated |
| Import invalid | Import bad file | Alert, no change | No write |
| Button re-inject | ChatGPT SPA navigation | Button reappears if removed | None |

**Confidence/trust defaults:** manual saves get `confidence: 0.9`; `type`
defaults to `note`; `status` defaults to `active`. Trust = `user-stated` for
selections/user turns, `assistant-stated` for assistant turns.

---

## 3. Common Failure Scenarios

| Symptom | Likely cause | Check / fix |
|---|---|---|
| Save button missing on ChatGPT | Content script didn't inject; URL not matched | Confirm URL is `chatgpt.com`/`chat.openai.com`; reload page; check page DevTools console for `[UAML]` / injection errors |
| Button appears, click does nothing | Service worker asleep/crashed | Open SW DevTools from `chrome://extensions`; look for errors; reload extension |
| Toast "Nothing to save" with text selected | Selection lost on click (focus) | Try selecting then clicking quickly; verify `getSelection()` in page console |
| Saved memory not in popup | Write failed silently / different origin | SW DevTools for `[UAML] capture failed`; verify IndexedDB `uaml` in Application tab |
| Popup blank / errors | Popup JS exception | Right-click popup → Inspect → Console |
| Search returns nothing unexpectedly | All-terms AND semantics | Try a single term; remember every term must match |
| Project assignment not persisting | Write race / closed too fast | Reopen popup; check `memories` store row `projectId` |
| Export downloads nothing | Browser blocked the download | Check Chrome download bar/settings; retry |
| Import "newer version" error | Backup from a future schema | Update the extension; do not edit `schemaVersion` by hand |
| Icon not showing in toolbar | SVG icon not rendered by Chrome | Known limitation; functionality unaffected (see §4) |
| Data gone after restart | Browser cleared site data / Incognito | Don't run in Incognito unless "Allow in Incognito" is on; check Chrome "clear on exit" settings |

---

## 4. Browser Compatibility Checklist

Primary target: **Chrome (stable, current)**. The extension is MV3 +
IndexedDB + standard DOM APIs — no exotic dependencies.

- [ ] **Chrome (latest stable)** — full pass of §1. *(Primary gate.)*
- [ ] **Chrome (one version back)** — smoke test A, B, C, J.
- [ ] **Microsoft Edge (Chromium)** — load unpacked, smoke test A, B, C, J.
- [ ] **Brave** — load unpacked, smoke test (note: shields may alter DOM).
- [ ] **Chromium** — optional, smoke test.
- [ ] **Firefox** — NOT supported in Phase 1 (MV3 + manifest differences).
      Document as a Phase 2+ port; do not block release on it.

Known compatibility notes:
- **SVG toolbar icon**: Chrome historically does not render SVG for extension
  icons. The extension still loads and works; the icon may show a default
  placeholder. *Action: ship PNGs (16/32/48/128) before public release.*
- **`crypto.randomUUID`**: available in all current Chromium — OK.
- **IndexedDB in Incognito**: ephemeral; data cleared on session end. Expected.
- **OPFS / WebGPU**: not used in Phase 1 (Phase 2 concern).
- **Shortcut conflicts**: Ctrl+Shift+M may collide with another extension or
  OS binding. Chrome shows the conflict at `chrome://extensions/shortcuts`;
  the command is a `suggested_key`, so the user can rebind. Test the shortcut
  on each browser (Chrome/Edge/Brave/Chromium all support `commands`).

Record for each browser tested: name, version, OS, pass/fail per smoke test.

---

## 5. Debugging Guide

There are **three independent JS contexts** — inspect the right one:

| Context | How to open DevTools | What lives here |
|---|---|---|
| **Service worker** | `chrome://extensions` → card → "service worker" link | Capture write path, IndexedDB writes, `onMessage` |
| **Popup** | Right-click the open popup → **Inspect** | Explorer UI, direct IndexedDB reads/writes, export/import |
| **Content script** | Open ChatGPT → page DevTools (F12) → Console | Button injection, capture, messaging to SW |

### Inspect the database
1. Popup or SW DevTools → **Application** tab → **Storage → IndexedDB**.
2. Expand **`uaml`** → stores `memories`, `projects`, `meta`.
3. `meta` should contain `{ name: "schemaVersion", value: 1 }`.
4. Verify a saved memory row has: `id`, `text`, `type`, `status:"active"`,
   `source.platform:"chatgpt"`, `source.trust`, `confidence`, timestamps.

### Reset to a clean state
- Application tab → **Clear storage** (for the extension origin), **or**
- DevTools console: `indexedDB.deleteDatabase('uaml')` then reload.

### Inspect message passing
- SW DevTools console → watch for incoming `CAPTURE_MEMORY` handling.
- Content script console → the `sendMessage` promise resolves to
  `{ ok: true, memory }` or `{ ok: false, error }`.

### Verify the content script is active
- Page console: `document.getElementById('uaml-save-btn')` → should be an
  element, not `null`.

### Force re-inject the button
- Reload the ChatGPT tab; the `MutationObserver` re-adds the button if removed.

---

## 6. Console Logs to Monitor

The MVP logs sparingly. Watch for these and treat any `error` as a failure.

| Log string | Context | Meaning |
|---|---|---|
| `[UAML] DB init failed` | Service worker | IndexedDB failed to open/migrate — **blocker** |
| `[UAML] capture failed` | Service worker | A save threw — inspect the attached error |
| `[UAML] command failed` | Service worker | Shortcut handler couldn't query/message the tab |
| (uncaught) `Missing #<id>` | Popup | Popup HTML/JS out of sync — **blocker** |
| (uncaught) any in SW | Service worker | Investigate before release |
| (uncaught) any on page | Content script | Injection/capture broke on ChatGPT DOM |

What you should **NOT** see:
- No network requests from the extension (it is fully local — verify in the
  **Network** tab of each context; only ChatGPT's own traffic should appear).
- No permission prompts beyond what the manifest declares (`storage`).
- No writes to any DB other than `uaml`.

Quick health probe (paste in popup DevTools console):
```js
indexedDB.databases().then(console.table);   // expect a "uaml" entry
```

---

## 7. Release Readiness Checklist

Do not begin Phase 2 until every box is checked.

### Functional
- [ ] §1 Manual checklist: 100% Pass on primary Chrome.
- [ ] No Fail/Blocked items remain (or each has a logged, accepted waiver).
- [ ] Export → Import round-trip preserves all data exactly.
- [ ] Data persists across popup close, browser restart, extension reload.

### Quality gates
- [ ] `npm run build` exits 0 (tsc clean + vite build).
- [ ] `npm test` exits 0 (54/54 runtime + manifest checks).
- [ ] No uncaught exceptions in any of the 3 contexts during §1.
- [ ] No unexpected network activity (privacy guarantee holds).
- [ ] Permissions are exactly `["storage"]`; host match is ChatGPT-only.

### Cross-browser
- [ ] Chrome latest: full pass.
- [ ] Edge (Chromium): smoke pass.
- [ ] Firefox explicitly deferred (documented, not a blocker).

### Polish / packaging (pre-public)
- [ ] Replace SVG icon with PNG set (16/32/48/128) — removes the icon caveat.
- [ ] README "Load the extension" steps verified by a fresh user.
- [ ] LICENSE present (MIT) and version in `package.json` is correct.
- [ ] `git init` + initial commit/tag `v0.1.0` (repo is currently unversioned).
- [ ] Screenshots/GIF of the flow for the README (optional but recommended).

### Sign-off
- [ ] QA owner: ______________  Date: __________  Chrome ver: __________
- [ ] All blockers resolved or formally waived.
- [ ] Decision: **GO / NO-GO** for freezing Phase 1 and starting Phase 2.

---

### Appendix — fast smoke test (5 minutes)
1. `npm run build` → load `dist/` unpacked → card shows no errors.
2. Open ChatGPT → button visible → select text → Save → toast.
3. Open popup → memory present → search finds it → pin it.
4. New project → assign memory → filter by project → shows.
5. Export → reload extension → Import (merge) → data intact.

If all 5 pass with a clean console in all three contexts, the MVP is
behaving as designed.
