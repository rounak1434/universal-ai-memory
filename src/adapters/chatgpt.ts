/** ChatGPT adapter — the only platform in the MVP. */
import type { CapturedText, PlatformAdapter } from './adapter';

export const chatgptAdapter: PlatformAdapter = {
  id: 'chatgpt',

  matches(url: string): boolean {
    return /^https:\/\/(chatgpt\.com|chat\.openai\.com)\//.test(url);
  },

  detectConversationId(): string | null {
    // ChatGPT thread URLs look like /c/<uuid>.
    const m = location.pathname.match(/\/c\/([0-9a-f-]+)/i);
    return m ? m[1] : null;
  },

  captureSelection(): CapturedText | null {
    const selection = window.getSelection?.()?.toString().trim();
    return selection ? { text: selection, trust: 'user-stated' } : null;
  },

  captureLatest(): CapturedText | null {
    // 1) Prefer an explicit user selection — intentional and DOM-agnostic.
    const selection = this.captureSelection();
    if (selection) return selection;

    // 2) Fall back to the latest message turn. ChatGPT tags turns with
    //    data-message-author-role ("user" | "assistant"). Selectors are
    //    intentionally loose so a markup tweak degrades rather than crashes.
    const turns = Array.from(
      document.querySelectorAll<HTMLElement>('[data-message-author-role]'),
    );
    const last = turns[turns.length - 1];
    if (last) {
      const role = last.getAttribute('data-message-author-role');
      // Prefer innerText (respects visibility) but fall back to textContent
      // so we degrade gracefully rather than crash (architecture §11.4).
      const text = (last.innerText || last.textContent || '').trim();
      if (text) {
        return {
          text,
          trust: role === 'user' ? 'user-stated' : 'assistant-stated',
        };
      }
    }

    return null;
  },
};
