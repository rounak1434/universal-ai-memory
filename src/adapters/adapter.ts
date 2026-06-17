/**
 * PlatformAdapter contract (architecture §11.4) — the plugin surface.
 * Adding a new AI platform later = one new file implementing this interface.
 * All per-site DOM fragility is isolated here.
 */
export interface CapturedText {
  text: string;
  /** Was this the user's own selection/turn, or assistant output? Drives trust. */
  trust: 'user-stated' | 'assistant-stated';
}

export interface PlatformAdapter {
  /** Stable platform id, e.g. 'chatgpt'. */
  id: string;

  /** True if this adapter handles the current page. */
  matches(url: string): boolean;

  /** Best-effort conversation id from the URL/DOM (may be null). */
  detectConversationId(): string | null;

  /**
   * Selection-only capture. Returns the user's current text selection, or
   * null if nothing is selected. No DOM fallback. Used by the keyboard
   * shortcut, which is explicitly "save the selection".
   */
  captureSelection(): CapturedText | null;

  /**
   * Pull the text to remember. MVP order of preference:
   *   1) the user's current text selection (most intentional + robust)
   *   2) the latest message turn in the thread (best-effort DOM scrape)
   * Returns null if nothing capturable is found.
   */
  captureLatest(): CapturedText | null;
}
