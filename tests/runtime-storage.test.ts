/**
 * RUNTIME verification of the actual storage engine.
 * Executes the real source modules against fake-indexeddb (a spec-compliant
 * IndexedDB implementation). This is genuine execution, not a mock of our code.
 */
import 'fake-indexeddb/auto';

import { DB_NAME, STORE, openDB, getAll } from '../src/storage/db';
import {
  createMemory,
  searchMemories,
  listMemories,
  updateMemory,
} from '../src/storage/memories.repo';
import { createProject, listProjects } from '../src/storage/projects.repo';
import {
  exportAll,
  bundleToJson,
  parseBundle,
  importBundle,
} from '../src/storage/transfer';

let passed = 0;
let failed = 0;
function check(name: string, cond: boolean, detail = ''): void {
  if (cond) {
    passed++;
    console.log(`  PASS  ${name}${detail ? ' -- ' + detail : ''}`);
  } else {
    failed++;
    console.log(`  FAIL  ${name}${detail ? ' -- ' + detail : ''}`);
  }
}

async function main(): Promise<void> {
  // --- Task 4: IndexedDB database is created -------------------------------
  console.log('\n[Task 4] IndexedDB database creation');
  const db = await openDB();
  check('database opens', !!db, `name="${db.name}" v${db.version}`);
  check('db name is "uaml"', db.name === DB_NAME);
  const stores = Array.from(db.objectStoreNames).sort();
  check(
    'object stores exist',
    ['memories', 'meta', 'projects'].every((s) => stores.includes(s)),
    stores.join(', '),
  );
  const meta = await getAll<{ name: string; value: unknown }>(STORE.meta);
  check(
    'meta seeded with schemaVersion',
    meta.some((m) => m.name === 'schemaVersion'),
    JSON.stringify(meta),
  );

  // --- Task 5: memory creation works --------------------------------------
  console.log('\n[Task 5] Memory creation');
  const m1 = await createMemory({
    text: 'I prefer SQLite over Postgres for local-first apps.',
    type: 'preference',
    source: { platform: 'chatgpt', trust: 'user-stated' },
  });
  check('createMemory returns a memory', !!m1, m1 ? `id=${m1.id}` : 'null');
  check('memory has id + timestamps', !!m1 && !!m1.id && m1.createdAt > 0);
  check('confidence defaulted to 0.9', m1?.confidence === 0.9, String(m1?.confidence));

  // sanitization: control + zero-width chars stripped, whitespace collapsed.
  // Build the dirty string from explicit char codes (no literal raw bytes).
  const ZWSP = String.fromCharCode(0x200b); // zero-width space
  const NUL = String.fromCharCode(0x00); // control char
  const dirty = `Hello${ZWSP}${NUL} world  spaced`;
  const m2 = await createMemory({
    text: dirty,
    source: { platform: 'chatgpt', trust: 'user-stated' },
  });
  check(
    'sanitizes control/zero-width chars + collapses spaces',
    m2?.text === 'Hello world spaced',
    JSON.stringify(m2?.text),
  );

  // empty after sanitize -> null
  const m3 = await createMemory({
    text: '     ',
    source: { platform: 'chatgpt', trust: 'user-stated' },
  });
  check('empty text rejected (null)', m3 === null);

  await createMemory({
    text: 'My goal is to ship the MVP this month.',
    type: 'goal',
    source: { platform: 'chatgpt', trust: 'user-stated' },
  });
  const all = await listMemories();
  check('stored memory count = 3', all.length === 3, `actual=${all.length}`);

  // --- Task 7: project creation works -------------------------------------
  console.log('\n[Task 7] Project creation');
  const p1 = await createProject({ name: 'Universal AI Memory Layer' });
  check('createProject returns project', !!p1, `id=${p1.id}`);
  const projects = await listProjects();
  check('project count = 1', projects.length === 1, `actual=${projects.length}`);
  if (m1) {
    const updated = await updateMemory(m1.id, { projectId: p1.id });
    check('memory assigned to project', updated?.projectId === p1.id);
  }

  // --- Task 6: memory search works ----------------------------------------
  console.log('\n[Task 6] Memory search');
  const byWord = await searchMemories({ text: 'sqlite' });
  check('keyword search finds match', byWord.length === 1, `hits=${byWord.length}`);
  const byWordCase = await searchMemories({ text: 'SQLITE PREFER' });
  check('multi-term case-insensitive AND', byWordCase.length === 1, `hits=${byWordCase.length}`);
  const noHit = await searchMemories({ text: 'kubernetes' });
  check('non-matching search returns 0', noHit.length === 0, `hits=${noHit.length}`);
  const byProject = await searchMemories({ projectId: p1.id });
  check('search by projectId', byProject.length === 1, `hits=${byProject.length}`);
  const unassigned = await searchMemories({ projectId: null });
  check('search unassigned (projectId=null)', unassigned.length === 2, `hits=${unassigned.length}`);

  // --- Task 8: export JSON works ------------------------------------------
  console.log('\n[Task 8] Export JSON');
  const bundle = await exportAll();
  check('export includes all memories', bundle.memories.length === 3, `count=${bundle.memories.length}`);
  check('export includes projects', bundle.projects.length === 1);
  check('export has schemaVersion + app tag', bundle.schemaVersion === 1 && bundle.app === 'universal-ai-memory');
  const json = bundleToJson(bundle);
  check('serializes to valid JSON', typeof json === 'string' && json.length > 0, `${json.length} bytes`);

  // --- Task 9: import JSON works ------------------------------------------
  console.log('\n[Task 9] Import JSON');
  const reparsed = parseBundle(json);
  check('parseBundle accepts our own export', reparsed.memories.length === 3);
  const replaceRes = await importBundle(reparsed, 'replace');
  check('import (replace) reports counts', replaceRes.memories === 3 && replaceRes.projects === 1, JSON.stringify(replaceRes));
  const afterReplace = await listMemories();
  check('store intact after replace', afterReplace.length === 3, `count=${afterReplace.length}`);
  await importBundle(reparsed, 'merge');
  const afterMerge = await listMemories();
  check('merge same ids = no duplicates', afterMerge.length === 3, `count=${afterMerge.length}`);

  let rejected = false;
  try { parseBundle('{"not":"ours"}'); } catch { rejected = true; }
  check('invalid bundle rejected', rejected);
  let badJsonRejected = false;
  try { parseBundle('}{ not json'); } catch { badJsonRejected = true; }
  check('malformed JSON rejected', badJsonRejected);

  console.log(`\n==== STORAGE RUNTIME: ${passed} passed, ${failed} failed ====`);
  if (failed > 0) process.exit(1);
}

main().catch((err) => {
  console.error('HARNESS CRASH:', err);
  process.exit(2);
});
