// Static validation of the BUILT extension package (dist/).
// Verifies MV3 required fields + that every referenced file exists on disk.
import { readFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const dist = join(dirname(fileURLToPath(import.meta.url)), '..', 'dist');
let pass = 0, fail = 0;
const ok = (n, c, d = '') => { (c ? pass++ : fail++); console.log(`  ${c ? 'PASS' : 'FAIL'}  ${n}${d ? ' -- ' + d : ''}`); };

const mPath = join(dist, 'manifest.json');
ok('dist/manifest.json exists', existsSync(mPath));
const m = JSON.parse(readFileSync(mPath, 'utf8'));

ok('manifest_version === 3', m.manifest_version === 3, String(m.manifest_version));
ok('has name', typeof m.name === 'string' && m.name.length > 0, m.name);
ok('has version', typeof m.version === 'string', m.version);
ok('declares background.service_worker', !!m.background?.service_worker, m.background?.service_worker);
ok('background type module', m.background?.type === 'module');
ok('declares action.default_popup', !!m.action?.default_popup, m.action?.default_popup);
ok('declares content_scripts', Array.isArray(m.content_scripts) && m.content_scripts.length > 0);
ok('content script matches ChatGPT only',
  JSON.stringify(m.content_scripts?.[0]?.matches?.sort()) ===
  JSON.stringify(['https://chat.openai.com/*', 'https://chatgpt.com/*']),
  JSON.stringify(m.content_scripts?.[0]?.matches));
ok('least-privilege permissions (storage only)',
  JSON.stringify(m.permissions) === JSON.stringify(['storage']), JSON.stringify(m.permissions));
ok('no host_permissions over-reach', !m.host_permissions || m.host_permissions.length === 0);

// Keyboard shortcut command (MV3 commands API)
ok('declares commands.save-selection', !!m.commands?.['save-selection'],
  JSON.stringify(m.commands?.['save-selection']));
ok('shortcut default Ctrl+Shift+M',
  m.commands?.['save-selection']?.suggested_key?.default === 'Ctrl+Shift+M',
  m.commands?.['save-selection']?.suggested_key?.default);
ok('shortcut mac Command+Shift+M',
  m.commands?.['save-selection']?.suggested_key?.mac === 'Command+Shift+M',
  m.commands?.['save-selection']?.suggested_key?.mac);

// Verify every referenced file actually exists in dist/
const refs = [
  m.background.service_worker,
  m.action.default_popup,
  ...(m.content_scripts?.[0]?.js ?? []),
  ...Object.values(m.icons ?? {}),
];
for (const r of refs) ok(`referenced file exists: ${r}`, existsSync(join(dist, r)));

console.log(`\n==== MANIFEST VALIDATION: ${pass} passed, ${fail} failed ====`);
process.exit(fail > 0 ? 1 : 0);
