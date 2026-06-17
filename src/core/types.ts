/**
 * Shared schemas — the single contract every layer depends on.
 *
 * PURE module: no chrome.*, no DOM, no IndexedDB. Portable + testable.
 * Derived from the architecture document (§6.3), trimmed to MVP scope
 * (no embeddings / score / graph fields yet — those are future phases).
 */

export const SCHEMA_VERSION = 1;

/** Classification of an atom (architecture §2.2). MVP uses a free `note` default. */
export type MemoryType =
  | 'note'
  | 'preference'
  | 'goal'
  | 'fact'
  | 'project'
  | 'skill'
  | 'decision'
  | 'identity';

export const MEMORY_TYPES: MemoryType[] = [
  'note',
  'preference',
  'goal',
  'fact',
  'project',
  'skill',
  'decision',
  'identity',
];

export type MemoryStatus = 'active' | 'archived' | 'trashed';

/** Where a memory came from — provenance + trust tier (security §10.1). */
export interface MemorySource {
  platform: string; // 'chatgpt'
  url?: string;
  conversationId?: string;
  /** user-stated content is highest trust; assistant/page content is lower. */
  trust: 'user-stated' | 'assistant-stated' | 'page-derived' | 'manual';
}

/** A semantic memory atom (architecture §6.3). */
export interface Memory {
  id: string;
  type: MemoryType;
  text: string;
  status: MemoryStatus;
  pinned: boolean;
  projectId: string | null;
  tags: string[];
  source: MemorySource;
  /** 0..1 — extraction confidence; manual saves default high. */
  confidence: number;
  createdAt: number; // epoch ms
  updatedAt: number;
}

/** A goal inside a project (architecture §6.3). */
export interface ProjectGoal {
  id: string;
  text: string;
  status: 'open' | 'done';
}

/** A project: the dominant retrieval/organization scope (architecture §1.4). */
export interface Project {
  id: string;
  name: string;
  goals: ProjectGoal[];
  status: 'active' | 'archived';
  createdAt: number;
  updatedAt: number;
}

/** Portable backup bundle for export/import (architecture §6.5). */
export interface ExportBundle {
  schemaVersion: number;
  app: 'universal-ai-memory';
  exportedAt: number;
  memories: Memory[];
  projects: Project[];
}

/** Fields a caller supplies when creating a memory; the rest are derived. */
export type NewMemoryInput = {
  text: string;
  type?: MemoryType;
  projectId?: string | null;
  tags?: string[];
  source: MemorySource;
  confidence?: number;
  pinned?: boolean;
};

export type NewProjectInput = {
  name: string;
  goals?: ProjectGoal[];
};
