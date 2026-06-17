/**
 * Memory Explorer (architecture §12.3 step 3) — the popup UI.
 * Runs in the extension origin, so it uses the storage layer directly.
 * Features (MVP): list, search, project filter, create project, assign
 * project, pin, delete, export JSON, import JSON.
 */
import type { Memory, Project } from '../core/types';
import {
  searchMemories,
  updateMemory,
  deleteMemory,
} from '../storage/memories.repo';
import { createProject, listProjects } from '../storage/projects.repo';
import {
  bundleToJson,
  exportAll,
  exportFilename,
  importBundle,
  parseBundle,
} from '../storage/transfer';

// --- element refs -----------------------------------------------------------
const $ = <T extends HTMLElement>(id: string): T => {
  const el = document.getElementById(id);
  if (!el) throw new Error(`Missing #${id}`);
  return el as T;
};

const searchEl = $<HTMLInputElement>('search');
const projectFilterEl = $<HTMLSelectElement>('project-filter');
const listEl = $<HTMLElement>('memory-list');
const statsEl = $<HTMLElement>('stats');
const btnExport = $<HTMLButtonElement>('btn-export');
const btnImport = $<HTMLButtonElement>('btn-import');
const btnNewProject = $<HTMLButtonElement>('btn-new-project');
const fileImport = $<HTMLInputElement>('file-import');

// --- state ------------------------------------------------------------------
let projects: Project[] = [];

// --- rendering --------------------------------------------------------------
function projectName(id: string | null): string {
  if (!id) return 'No project';
  return projects.find((p) => p.id === id)?.name ?? 'Unknown';
}

function renderProjectFilter(): void {
  const current = projectFilterEl.value || '__all__';
  projectFilterEl.innerHTML = '';
  const opts: Array<[string, string]> = [
    ['__all__', 'All projects'],
    ['__none__', 'No project'],
    ...projects.map((p) => [p.id, p.name] as [string, string]),
  ];
  for (const [value, label] of opts) {
    const o = document.createElement('option');
    o.value = value;
    o.textContent = label;
    projectFilterEl.appendChild(o);
  }
  projectFilterEl.value = opts.some(([v]) => v === current) ? current : '__all__';
}

function projectSelect(memory: Memory): HTMLSelectElement {
  const sel = document.createElement('select');
  const none = document.createElement('option');
  none.value = '';
  none.textContent = 'No project';
  sel.appendChild(none);
  for (const p of projects) {
    const o = document.createElement('option');
    o.value = p.id;
    o.textContent = p.name;
    sel.appendChild(o);
  }
  sel.value = memory.projectId ?? '';
  sel.addEventListener('change', async () => {
    await updateMemory(memory.id, { projectId: sel.value || null });
    await refresh();
  });
  return sel;
}

function memoryCard(memory: Memory): HTMLElement {
  const card = document.createElement('div');
  card.className = 'card' + (memory.pinned ? ' pinned' : '');

  const text = document.createElement('div');
  text.className = 'text';
  text.textContent = memory.text;
  card.appendChild(text);

  const meta = document.createElement('div');
  meta.className = 'meta';
  const date = new Date(memory.createdAt).toLocaleDateString();
  meta.innerHTML = `
    <span class="badge">${memory.type}</span>
    <span class="badge">${memory.source.platform}</span>
    <span class="badge">${projectName(memory.projectId)}</span>
    <span>${date}</span>
  `;
  card.appendChild(meta);

  const row = document.createElement('div');
  row.className = 'row';

  const pin = document.createElement('button');
  pin.className = 'ghost small';
  pin.textContent = memory.pinned ? '★ Pinned' : '☆ Pin';
  pin.addEventListener('click', async () => {
    await updateMemory(memory.id, { pinned: !memory.pinned });
    await refresh();
  });

  const del = document.createElement('button');
  del.className = 'danger small';
  del.textContent = 'Delete';
  del.addEventListener('click', async () => {
    if (confirm('Delete this memory permanently?')) {
      await deleteMemory(memory.id);
      await refresh();
    }
  });

  row.appendChild(pin);
  row.appendChild(projectSelect(memory));
  row.appendChild(del);
  card.appendChild(row);

  return card;
}

function renderList(memories: Memory[]): void {
  listEl.innerHTML = '';
  if (memories.length === 0) {
    const p = document.createElement('p');
    p.className = 'empty';
    p.textContent = 'No memories yet. Save some from ChatGPT!';
    listEl.appendChild(p);
    return;
  }
  for (const m of memories) listEl.appendChild(memoryCard(m));
}

// --- data flow --------------------------------------------------------------
function currentProjectFilter(): string | null | undefined {
  const v = projectFilterEl.value;
  if (v === '__all__') return undefined; // any project
  if (v === '__none__') return null; // unassigned only
  return v; // specific project id
}

async function refresh(): Promise<void> {
  projects = await listProjects();
  renderProjectFilter();
  const memories = await searchMemories({
    text: searchEl.value,
    projectId: currentProjectFilter(),
    status: 'active',
  });
  renderList(memories);
  statsEl.textContent = `${memories.length} shown · ${projects.length} projects`;
}

// --- actions ----------------------------------------------------------------
function download(filename: string, content: string): void {
  const blob = new Blob([content], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

async function handleExport(): Promise<void> {
  const bundle = await exportAll();
  download(exportFilename(), bundleToJson(bundle));
}

async function handleImportFile(file: File): Promise<void> {
  try {
    const raw = await file.text();
    const bundle = parseBundle(raw);
    const mode = confirm(
      'Import mode:\n\nOK = MERGE into existing memories\nCancel = REPLACE everything',
    )
      ? 'merge'
      : 'replace';
    const result = await importBundle(bundle, mode);
    alert(`Imported ${result.memories} memories, ${result.projects} projects (${result.mode}).`);
    await refresh();
  } catch (err) {
    alert(`Import failed: ${(err as Error).message}`);
  }
}

async function handleNewProject(): Promise<void> {
  const name = prompt('New project name:');
  if (name && name.trim()) {
    await createProject({ name: name.trim() });
    await refresh();
  }
}

// --- wiring -----------------------------------------------------------------
searchEl.addEventListener('input', debounce(() => void refresh(), 180));
projectFilterEl.addEventListener('change', () => void refresh());
btnNewProject.addEventListener('click', () => void handleNewProject());
btnExport.addEventListener('click', () => void handleExport());
btnImport.addEventListener('click', () => fileImport.click());
fileImport.addEventListener('change', () => {
  const file = fileImport.files?.[0];
  if (file) void handleImportFile(file);
  fileImport.value = '';
});

function debounce<A extends unknown[]>(fn: (...args: A) => void, ms: number) {
  let t: number | undefined;
  return (...args: A) => {
    window.clearTimeout(t);
    t = window.setTimeout(() => fn(...args), ms);
  };
}

void refresh();
