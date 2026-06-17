/**
 * Memory repository — CRUD + simple search over the `memories` store.
 * Search is plain substring/keyword matching for the MVP (no embeddings).
 */
import { buildMemory } from '../core/capture';
import type { Memory, MemoryStatus, NewMemoryInput } from '../core/types';
import { STORE, getAll, getByKey, put, remove } from './db';

export interface MemoryQuery {
  text?: string; // keyword filter (case-insensitive, all terms must match)
  projectId?: string | null; // exact project; undefined = any
  status?: MemoryStatus; // defaults to 'active'
  tag?: string;
}

/** Create + persist a memory from raw input. Returns the stored atom, or null. */
export async function createMemory(input: NewMemoryInput): Promise<Memory | null> {
  const memory = buildMemory(input);
  if (!memory) return null;
  await put(STORE.memories, memory);
  return memory;
}

export async function getMemory(id: string): Promise<Memory | undefined> {
  return getByKey<Memory>(STORE.memories, id);
}

export async function listMemories(): Promise<Memory[]> {
  return getAll<Memory>(STORE.memories);
}

/** Update mutable fields of a memory; bumps updatedAt. */
export async function updateMemory(
  id: string,
  patch: Partial<Pick<Memory, 'text' | 'type' | 'projectId' | 'tags' | 'pinned' | 'status'>>,
): Promise<Memory | undefined> {
  const existing = await getMemory(id);
  if (!existing) return undefined;
  const updated: Memory = { ...existing, ...patch, updatedAt: Date.now() };
  await put(STORE.memories, updated);
  return updated;
}

export async function deleteMemory(id: string): Promise<void> {
  await remove(STORE.memories, id);
}

/** Soft-delete: move to trashed status (recoverable). */
export async function trashMemory(id: string): Promise<Memory | undefined> {
  return updateMemory(id, { status: 'trashed' });
}

/**
 * Search memories. For the MVP this loads all rows and filters in memory —
 * trivial at the thousands-of-records scale (architecture §9.1). When the
 * corpus grows we swap in indexed/cursor queries without changing callers.
 */
export async function searchMemories(query: MemoryQuery = {}): Promise<Memory[]> {
  const { text, projectId, status = 'active', tag } = query;
  const terms = (text ?? '')
    .toLowerCase()
    .split(/\s+/)
    .map((t) => t.trim())
    .filter(Boolean);

  const all = await listMemories();
  return all
    .filter((m) => m.status === status)
    .filter((m) => (projectId === undefined ? true : m.projectId === projectId))
    .filter((m) => (tag ? m.tags.includes(tag.toLowerCase()) : true))
    .filter((m) => {
      if (terms.length === 0) return true;
      const hay = m.text.toLowerCase();
      return terms.every((t) => hay.includes(t));
    })
    .sort((a, b) => {
      // Pinned first, then most recent.
      if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
      return b.createdAt - a.createdAt;
    });
}
