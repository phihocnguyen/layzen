// Zips the built extension for the Chrome Web Store.
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { zipSync } from 'fflate';

const { version } = JSON.parse(readFileSync('dist/manifest.json', 'utf8'));
const files = {};
for (const entry of readdirSync('dist', { recursive: true, withFileTypes: true })) {
  if (!entry.isFile()) continue;
  const path = join(entry.parentPath, entry.name);
  // Zip paths use forward slashes on every system.
  files[relative('dist', path).replaceAll('\\', '/')] = readFileSync(path);
}

mkdirSync('release', { recursive: true });
const target = join('release', `layzen-${version}.zip`);
writeFileSync(target, zipSync(files, { level: 9 }));
console.log(`Packaged ${Object.keys(files).length} files into ${target}`);
