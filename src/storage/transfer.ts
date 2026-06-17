/**
 * Export / import — the MVP backup, migration, and "sync" story
 * (architecture §6.5). One portable JSON bundle; no cloud.
 */
import { SCHEMA_VERSION, type ExportBundle, type Memory, type Project } from '../core/types';
import { STORE, clearStore, getAll, putMany } from './db';

/** Build a full backup bundle from current storage. */
export async function exportAll(): Promise<ExportBundle> {
  const [memories, projects] = await Promise.all([
    getAll<Memory>(STORE.memories),
    getAll<Project>(STORE.projects),
  ]);
  return {
    schemaVersion: SCHEMA_VERSION,
    app: 'universal-ai-memory',
    exportedAt: Date.now(),
    memories,
    projects,
  };
}

/** Serialize a bundle to a pretty JSON string for download. */
export function bundleToJson(bundle: ExportBundle): string {
  return JSON.stringify(bundle, null, 2);
}

/** Suggested export filename, e.g. uaml-backup-2026-06-17.json */
export function exportFilename(now = new Date()): string {
  const date = now.toISOString().slice(0, 10);
  return `uaml-backup-${date}.json`;
}

export interface ImportResult {
  memories: number;
  projects: number;
  mode: 'merge' | 'replace';
}

/**
 * Validate + parse an untrusted import string (imports are untrusted input,
 * security §10.4). Throws on a malformed bundle.
 */
export function parseBundle(raw: string): ExportBundle {
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    throw new Error('File is not valid JSON.');
  }
  if (!isBundle(data)) {
    throw new Error('File is not a Universal AI Memory backup.');
  }
  if (data.schemaVersion > SCHEMA_VERSION) {
    throw new Error(
      `Backup is from a newer version (schema ${data.schemaVersion}). Please update the extension.`,
    );
  }
  return data;
}

/**
 * Import a parsed bundle.
 *  - 'merge'   : put records, overwriting any with the same id (id is content key)
 *  - 'replace' : wipe existing stores first, then put
 */
export async function importBundle(
  bundle: ExportBundle,
  mode: 'merge' | 'replace' = 'merge',
): Promise<ImportResult> {
  if (mode === 'replace') {
    await clearStore(STORE.memories);
    await clearStore(STORE.projects);
  }
  await putMany(STORE.projects, bundle.projects);
  await putMany(STORE.memories, bundle.memories);
  return { memories: bundle.memories.length, projects: bundle.projects.length, mode };
}

/** Structural validation guard — defensive against corrupt/hostile files. */
function isBundle(v: unknown): v is ExportBundle {
  if (typeof v !== 'object' || v === null) return false;
  const b = v as Record<string, unknown>;
  return (
    b.app === 'universal-ai-memory' &&
    typeof b.schemaVersion === 'number' &&
    Array.isArray(b.memories) &&
    Array.isArray(b.projects)
  );
}
