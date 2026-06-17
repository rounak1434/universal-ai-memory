/**
 * Typed message protocol between contexts.
 * Content scripts run in the PAGE origin and cannot touch the extension's
 * IndexedDB, so they send capture requests to the service worker, which owns
 * the write path. The popup runs in the extension origin and uses storage
 * directly — it does not go through here.
 */
import type { Memory, NewMemoryInput } from '../core/types';

/** Content script -> service worker: persist a captured memory. */
export type Message = {
  type: 'CAPTURE_MEMORY';
  payload: NewMemoryInput;
};

/** Service worker -> content script: keyboard shortcut fired; capture selection. */
export type RuntimeCommand = {
  type: 'TRIGGER_CAPTURE';
};

export type CaptureResponse =
  | { ok: true; memory: Memory }
  | { ok: false; error: string };
