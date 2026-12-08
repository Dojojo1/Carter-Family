import assert from 'node:assert/strict';
import { access, readFile, readdir, stat } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import process from 'node:process';
import { spawnSync } from 'node:child_process';

const root = fileURLToPath(new URL('../../', import.meta.url));
const directories = JSON.parse(
  await readFile(path.join(root, 'scripts/maintenance/project-directories.json'), 'utf8'),
);
for (const directory of directories) {
  assert.ok(
    (await stat(path.join(root, directory))).isDirectory(),
    'Dossier manquant : ' + directory,
  );
}
const files = [];
async function walk(directory) {
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    if (
      [
        '.tmp',
        '.git',
        'node_modules',
        '.next',
        'dist',
        '.turbo',
        'coverage',
        'playwright-report',
        'test-results',
        'generated',
      ].includes(entry.name)
    )
      continue;
    const target = path.join(directory, entry.name);
    if (entry.isDirectory()) await walk(target);
    else files.push(target);
  }
}
await walk(root);
let jsonCount = 0;
let linkCount = 0;
for (const file of files) {
  if (file.endsWith('.json') || file.endsWith('.prettierrc')) {
    JSON.parse(await readFile(file, 'utf8'));
    jsonCount++;
  }
  if (file.endsWith('.md')) {
    const content = await readFile(file, 'utf8');
    for (const match of content.matchAll(/\]\(([^)]+)\)/g)) {
      const target = match[1].replace(/^<|>$/g, '').split('#')[0];
      if (!target || /^[a-z][a-z0-9+.-]*:/i.test(target) || target.startsWith('/')) continue;
      await access(path.resolve(path.dirname(file), target));
      linkCount++;
    }
  }
}
async function exists(relativePath) {
  try {
    await access(path.join(root, relativePath));
    return true;
  } catch {
    return false;
  }
}
// Phase 02 : installation pnpm approuvée, lockfile unique et reproductible.
assert.ok(await exists('pnpm-lock.yaml'), 'Lockfile pnpm manquant.');
for (const forbidden of ['package-lock.json', 'yarn.lock', 'index.html', 'src', 'public']) {
  assert.ok(!(await exists(forbidden)), 'Élément hors architecture à la racine : ' + forbidden);
}
for (const file of files) {
  const name = path.basename(file);
  // Seuls les modèles .env.example sont versionnables ; les vrais .env restent locaux :
  // un .env ignoré par Git (jamais commitable) est accepté, un .env suivi ou non ignoré est refusé.
  const ignored =
    spawnSync('git', ['check-ignore', '-q', path.relative(root, file)], { cwd: root }).status === 0;
  assert.ok(
    !/^.env(..+)?$/.test(name) || name.endsWith('.example') || ignored,
    'Fichier .env réel détecté : ' + path.relative(root, file),
  );
}
process.stdout.write(
  'Structure OK : ' +
    directories.length +
    ' dossiers, ' +
    jsonCount +
    ' JSON, ' +
    linkCount +
    ' liens locaux.\n',
);
