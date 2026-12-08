import { mkdir, readFile } from 'node:fs/promises';

const root = new URL('../../', import.meta.url);
const directories = JSON.parse(
  await readFile(new URL('../maintenance/project-directories.json', import.meta.url), 'utf8'),
);
for (const directory of directories) {
  await mkdir(new URL(directory + '/', root), { recursive: true });
}
