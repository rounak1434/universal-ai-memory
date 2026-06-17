/**
 * Content script entrypoint (architecture §0, capture pipeline §2).
 * Runs in the page origin. Responsibilities:
 *   - pick the adapter for this site
 *   - inject a floating "Save to Memory" button (MVP = manual save)
 *   - on click: capture text via the adapter, send to the service worker
 *   - show lightweight feedback (toast)
 * No storage access here (page origin can't see extension IndexedDB).
 */
import { chatgptAdapter } from '../adapters/chatgpt';
import type { CapturedText, PlatformAdapter } from '../adapters/adapter';
import { sendMessage } from '../messaging/client';
import type { RuntimeCommand } from '../messaging/protocol';

const ADAPTERS: PlatformAdapter[] = [chatgptAdapter];

const BTN_ID = 'uaml-save-btn';
const TOAST_ID = 'uaml-toast';

function pickAdapter(): PlatformAdapter | null {
  const url = location.href;
  return ADAPTERS.find((a) => a.matches(url)) ?? null;
}

function toast(message: string, kind: 'ok' | 'err' = 'ok'): void {
  let el = document.getElementById(TOAST_ID);
  if (!el) {
    el = document.createElement('div');
    el.id = TOAST_ID;
    document.body.appendChild(el);
  }
  el.textContent = message;
  el.dataset.kind = kind;
  el.style.opacity = '1';
  el.style.transform = 'translateY(0)';
  window.setTimeout(() => {
    if (el) {
      el.style.opacity = '0';
      el.style.transform = 'translateY(8px)';
    }
  }, 2200);
}

/** Single save path: persist a captured text via the service worker. */
async function saveCaptured(adapter: PlatformAdapter, captured: CapturedText): Promise<void> {
  const res = await sendMessage({
    type: 'CAPTURE_MEMORY',
    payload: {
      text: captured.text,
      source: {
        platform: adapter.id,
        url: location.href,
        conversationId: adapter.detectConversationId() ?? undefined,
        trust: captured.trust,
      },
    },
  });

  if (res.ok) {
    const preview = res.memory.text.slice(0, 40);
    toast(`Saved: "${preview}${res.memory.text.length > 40 ? '…' : ''}"`);
  } else {
    toast(res.error, 'err');
  }
}

/** Floating button: selection, else latest turn. */
async function handleSave(adapter: PlatformAdapter): Promise<void> {
  const captured = adapter.captureLatest();
  if (!captured) {
    toast('Nothing to save. Select text or open a chat.', 'err');
    return;
  }
  await saveCaptured(adapter, captured);
}

/** Keyboard shortcut: selection only (no latest-turn fallback). */
async function handleShortcut(adapter: PlatformAdapter): Promise<void> {
  const captured = adapter.captureSelection();
  if (!captured) {
    toast('Select text first.', 'err');
    return;
  }
  await saveCaptured(adapter, captured);
}

function injectButton(adapter: PlatformAdapter): void {
  if (document.getElementById(BTN_ID)) return;

  const btn = document.createElement('button');
  btn.id = BTN_ID;
  btn.type = 'button';
  btn.textContent = '💾 Save to Memory';
  btn.title = 'Save the current selection (or latest message) to your local memory';
  btn.addEventListener('click', () => {
    void handleSave(adapter);
  });

  injectStyles();
  document.body.appendChild(btn);
}

function injectStyles(): void {
  if (document.getElementById('uaml-styles')) return;
  const style = document.createElement('style');
  style.id = 'uaml-styles';
  style.textContent = `
    #${BTN_ID} {
      position: fixed; right: 20px; bottom: 20px; z-index: 2147483646;
      padding: 10px 14px; border: none; border-radius: 999px;
      background: #10a37f; color: #fff; font: 600 13px/1 system-ui, sans-serif;
      box-shadow: 0 4px 14px rgba(0,0,0,.25); cursor: pointer;
    }
    #${BTN_ID}:hover { background: #0e8c6d; }
    #${BTN_ID}:active { transform: translateY(1px); }
    #${TOAST_ID} {
      position: fixed; right: 20px; bottom: 70px; z-index: 2147483647;
      max-width: 320px; padding: 10px 14px; border-radius: 10px;
      background: #1f2937; color: #fff; font: 500 13px/1.35 system-ui, sans-serif;
      box-shadow: 0 6px 20px rgba(0,0,0,.3);
      opacity: 0; transform: translateY(8px);
      transition: opacity .2s ease, transform .2s ease; pointer-events: none;
    }
    #${TOAST_ID}[data-kind="err"] { background: #b91c1c; }
  `;
  document.head.appendChild(style);
}

function main(): void {
  const adapter = pickAdapter();
  if (!adapter) return;
  injectButton(adapter);

  // Keyboard shortcut: service worker forwards TRIGGER_CAPTURE here.
  chrome.runtime.onMessage.addListener((msg: RuntimeCommand) => {
    if (msg?.type === 'TRIGGER_CAPTURE') void handleShortcut(adapter);
  });

  // ChatGPT is an SPA; the button can get torn out on navigation. Re-inject
  // if it disappears. Cheap, debounced-by-existence-check observer.
  const observer = new MutationObserver(() => {
    if (!document.getElementById(BTN_ID)) injectButton(adapter);
  });
  observer.observe(document.body, { childList: true, subtree: false });
}

main();
