/** Prefixed, sortable-enough unique IDs. Pure, dependency-free. */
export function newId(prefix: string): string {
  // crypto.randomUUID is available in SW, content scripts, and popup.
  return `${prefix}_${crypto.randomUUID()}`;
}

export const memoryId = () => newId('mem');
export const projectId = () => newId('proj');
export const goalId = () => newId('goal');
