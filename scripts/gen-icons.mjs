/**
 * Generate PNG extension icons from icons/icon.svg.
 * Run: node scripts/gen-icons.mjs  (or npm run icons)
 */
import sharp from 'sharp';
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const svg = readFileSync(join(root, 'icons', 'icon.svg'));
const sizes = [16, 32, 48, 128];

for (const s of sizes) {
  const out = join(root, 'icons', `icon-${s}.png`);
  await sharp(svg, { density: 384 }).resize(s, s).png().toFile(out);
  console.log(`wrote icons/icon-${s}.png`);
}
