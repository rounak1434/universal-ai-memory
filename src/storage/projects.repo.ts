/** Project repository — CRUD over the `projects` store (architecture §1.4). */
import { projectId as newProjectId } from '../core/ids';
import type { Project, NewProjectInput } from '../core/types';
import { STORE, getAll, getByKey, put, remove } from './db';

export async function createProject(input: NewProjectInput): Promise<Project> {
  const now = Date.now();
  const project: Project = {
    id: newProjectId(),
    name: input.name.trim() || 'Untitled project',
    goals: input.goals ?? [],
    status: 'active',
    createdAt: now,
    updatedAt: now,
  };
  await put(STORE.projects, project);
  return project;
}

export async function getProject(id: string): Promise<Project | undefined> {
  return getByKey<Project>(STORE.projects, id);
}

export async function listProjects(): Promise<Project[]> {
  const all = await getAll<Project>(STORE.projects);
  return all.sort((a, b) => a.name.localeCompare(b.name));
}

export async function updateProject(
  id: string,
  patch: Partial<Pick<Project, 'name' | 'goals' | 'status'>>,
): Promise<Project | undefined> {
  const existing = await getProject(id);
  if (!existing) return undefined;
  const updated: Project = { ...existing, ...patch, updatedAt: Date.now() };
  await put(STORE.projects, updated);
  return updated;
}

export async function deleteProject(id: string): Promise<void> {
  await remove(STORE.projects, id);
}
