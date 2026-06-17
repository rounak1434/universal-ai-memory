/**
 * RUNTIME verification of the ChatGPT adapter against a real DOM (jsdom).
 * Exercises the actual src/adapters/chatgpt.ts logic.
 */
import { JSDOM } from 'jsdom';

let passed = 0;
let failed = 0;
function check(name: string, cond: boolean, detail = ''): void {
  if (cond) { passed++; console.log(`  PASS  ${name}${detail ? ' -- ' + detail : ''}`); }
  else { failed++; console.log(`  FAIL  ${name}${detail ? ' -- ' + detail : ''}`); }
}

function installDom(url: string, body: string): JSDOM {
  const dom = new JSDOM(`<!doctype html><html><body>${body}</body></html>`, { url });
  const w = dom.window as unknown as Record<string, unknown>;
  (globalThis as Record<string, unknown>).window = w;
  (globalThis as Record<string, unknown>).document = dom.window.document;
  (globalThis as Record<string, unknown>).location = dom.window.location;
  (globalThis as Record<string, unknown>).HTMLElement = dom.window.HTMLElement;
  return dom;
}

async function main(): Promise<void> {
  console.log('\n[Task 10] ChatGPT adapter capture logic');

  // Simulate a ChatGPT thread with a user turn and an assistant turn.
  const body = `
    <div data-message-author-role="user">What database should I use?</div>
    <div data-message-author-role="assistant">For local-first apps, SQLite is a great choice.</div>
  `;
  installDom('https://chatgpt.com/c/abc-123-def', body);

  // import AFTER globals are installed so module-eval sees the DOM
  const { chatgptAdapter } = await import('../src/adapters/chatgpt');

  check('matches chatgpt.com', chatgptAdapter.matches('https://chatgpt.com/c/x'));
  check('matches chat.openai.com', chatgptAdapter.matches('https://chat.openai.com/c/x'));
  check('rejects other sites', !chatgptAdapter.matches('https://claude.ai/chat/x'));

  check(
    'detectConversationId from URL',
    chatgptAdapter.detectConversationId() === 'abc-123-def',
    String(chatgptAdapter.detectConversationId()),
  );

  // No selection -> falls back to latest turn (assistant), trust downgraded.
  const cap1 = chatgptAdapter.captureLatest();
  check('captureLatest returns latest turn', !!cap1, JSON.stringify(cap1));
  check('latest turn text correct', cap1?.text === 'For local-first apps, SQLite is a great choice.', cap1?.text);
  check('assistant turn => assistant-stated trust', cap1?.trust === 'assistant-stated', cap1?.trust);

  // With an explicit user selection -> selection wins, user-stated trust.
  (globalThis as Record<string, unknown>).window = {
    ...(globalThis as Record<string, unknown>).window as object,
    getSelection: () => ({ toString: () => '  my pinned selection  ' }),
  };
  const cap2 = chatgptAdapter.captureLatest();
  check('selection takes priority', cap2?.text === 'my pinned selection', cap2?.text);
  check('selection => user-stated trust', cap2?.trust === 'user-stated', cap2?.trust);

  // captureSelection: selection-only path used by the keyboard shortcut.
  const cap3 = chatgptAdapter.captureSelection();
  check('captureSelection returns selection', cap3?.text === 'my pinned selection', cap3?.text);
  check('captureSelection trust user-stated', cap3?.trust === 'user-stated', cap3?.trust);

  // captureSelection with NO selection -> null (drives "Select text first.").
  (globalThis as Record<string, unknown>).window = {
    ...(globalThis as Record<string, unknown>).window as object,
    getSelection: () => ({ toString: () => '   ' }),
  };
  check('captureSelection null when empty', chatgptAdapter.captureSelection() === null);
  check('captureLatest falls back when no selection', chatgptAdapter.captureLatest()?.trust === 'assistant-stated');

  // Empty page, no selection -> null
  installDom('https://chatgpt.com/', '');
  check('empty page => null capture', chatgptAdapter.captureLatest() === null);
  check('empty page => null selection', chatgptAdapter.captureSelection() === null);
  check('no thread => conversationId null', chatgptAdapter.detectConversationId() === null);

  console.log(`\n==== ADAPTER RUNTIME: ${passed} passed, ${failed} failed ====`);
  if (failed > 0) process.exit(1);
}

main().catch((err) => { console.error('HARNESS CRASH:', err); process.exit(2); });
