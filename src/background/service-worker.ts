/**
 * Service worker — orchestration + the write path for content-script captures.
 *
 * MV3 note (architecture §0): this worker is ephemeral. We keep it stateless —
 * every handler reads/writes IndexedDB and returns. No in-memory state is
 * assumed to survive between events.
 */
import { createMemory } from '../storage/memories.repo';
import { openDB } from '../storage/db';
import type { CaptureResponse, Message, RuntimeCommand } from '../messaging/protocol';

// Ensure the DB (and its migrations) exist on install.
chrome.runtime.onInstalled.addListener(() => {
  openDB().catch((err) => console.error('[UAML] DB init failed', err));
});

// Keyboard shortcut (MV3 commands API). The selection lives in the page, so
// the worker just forwards a trigger to the active tab's content script,
// which reads the selection and sends back a CAPTURE_MEMORY (one write path).
chrome.commands.onCommand.addListener((command) => {
  if (command !== 'save-selection') return;
  chrome.tabs
    .query({ active: true, currentWindow: true })
    .then(([tab]) => {
      if (tab?.id == null) return;
      const msg: RuntimeCommand = { type: 'TRIGGER_CAPTURE' };
      // Fails silently if the tab has no content script (unsupported site).
      void chrome.tabs.sendMessage(tab.id, msg).catch(() => {});
    })
    .catch((err) => console.error('[UAML] command failed', err));
});

chrome.runtime.onMessage.addListener(
  (msg: Message, _sender, sendResponse: (r: CaptureResponse) => void) => {
    if (msg?.type === 'CAPTURE_MEMORY') {
      createMemory(msg.payload)
        .then((memory) => {
          if (memory) sendResponse({ ok: true, memory });
          else sendResponse({ ok: false, error: 'Nothing to save (empty text).' });
        })
        .catch((err) => {
          console.error('[UAML] capture failed', err);
          sendResponse({ ok: false, error: String(err?.message ?? err) });
        });
      return true; // keep the message channel open for the async response
    }
    return false;
  },
);
