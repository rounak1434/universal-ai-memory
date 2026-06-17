import { memoryId } from './ids';
import type { Memory, NewMemoryInput } from './types';

/** Max stored length for a single memory (defensive cap, security 10.3). */
export const MAX_MEMORY_LEN = 4000;

// Built from string escapes (ASCII-only source) to avoid embedding raw bytes.
// Control chars 0x00-0x1F and 0x7F-0x9F, EXCEPT \t (0x09) and \n (0x0A).
const CONTROL_CHARS = new RegExp(
  '[\u0000-\u0008\u000B-\u001F\u007F-\u009F]',
  'g',
);
// Zero-width / BOM characters often used to smuggle hidden content.
const ZERO_WIDTH = new RegExp('[\u200B-\u200D\uFEFF]', 'g');

/**
 * Sanitize captured text before it ever becomes a memory.
 * Captured page content is adversarial input (security 10.3):
 *  - strip control + zero-width characters
 *  - normalize newlines and collapse whitespace
 *  - hard length cap
 * We deliberately keep normal punctuation/markdown — it is just text.
 */
export function sanitizeText(raw: string): string {
  return raw
    .replace(CONTROL_CHARS, '')
    .replace(ZERO_WIDTH, '')
    .replace(/\r\n?/g, '\n')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
    .slice(0, MAX_MEMORY_LEN);
}

/**
 * Build a Memory atom from caller input. Pure aside from Date.now()/id gen,
 * which is acceptable on the write path. Returns null if text is empty
 * after sanitization.
 */
export function buildMemory(input: NewMemoryInput): Memory | null {
  const text = sanitizeText(input.text);
  if (!text) return null;

  const now = Date.now();
  return {
    id: memoryId(),
    type: input.type ?? 'note',
    text,
    status: 'active',
    pinned: input.pinned ?? false,
    projectId: input.projectId ?? null,
    tags: (input.tags ?? []).map((t) => t.trim().toLowerCase()).filter(Boolean),
    source: input.source,
    confidence: input.confidence ?? 0.9, // manual save = high confidence
    createdAt: now,
    updatedAt: now,
  };
}
