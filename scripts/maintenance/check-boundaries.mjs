import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';

const root = fileURLToPath(new URL('../../', import.meta.url));
const workspaces = new Map();
for (const group of ['apps', 'packages']) {
  for (const entry of await readdir(path.join(root, group), { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    const directory = path.join(root, group, entry.name);
    const manifest = JSON.parse(await readFile(path.join(directory, 'package.json'), 'utf8'));
    workspaces.set(manifest.name, { group, directory, manifest });
  }
}
const graph = new Map();
for (const [name, workspace] of workspaces) {
  const edges = [];
  for (const [dependency, version] of Object.entries({
    ...workspace.manifest.dependencies,
    ...workspace.manifest.devDependencies,
  })) {
    if (version.startsWith('workspace:')) {
      assert.ok(workspaces.has(dependency), 'Workspace absent : ' + dependency);
      assert.notEqual(
        workspaces.get(dependency).group,
        'apps',
        'Dépendance interdite vers une application : ' + name,
      );
      edges.push(dependency);
    }
    if (dependency === '@carter-family/database' || dependency.startsWith('@prisma/')) {
      assert.ok(
        ['@carter-family/website', '@carter-family/database'].includes(name),
        'Accès database interdit : ' + name,
      );
    }
  }
  graph.set(name, edges);
}
const active = new Set();
const done = new Set();
function visit(name) {
  assert.ok(!active.has(name), 'Cycle de dépendances : ' + name);
  if (done.has(name)) return;
  active.add(name);
  for (const edge of graph.get(name)) visit(edge);
  active.delete(name);
  done.add(name);
}
for (const name of graph.keys()) visit(name);

const sources = [];
async function walk(directory) {
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    if (['dist', 'node_modules', '.next', 'generated'].includes(entry.name)) continue;
    const target = path.join(directory, entry.name);
    if (entry.isDirectory()) await walk(target);
    else if (/\.[cm]?[jt]sx?$/.test(entry.name)) sources.push(target);
  }
}
for (const workspace of workspaces.values()) await walk(workspace.directory);
let importCount = 0;
for (const file of sources) {
  const owner = [...workspaces.values()].find((workspace) =>
    file.startsWith(workspace.directory + path.sep),
  );
  const content = await readFile(file, 'utf8');
  const source = ts.createSourceFile(file, content, ts.ScriptTarget.Latest, true);
  function check(node) {
    let specifier;
    if (
      (ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) &&
      node.moduleSpecifier &&
      ts.isStringLiteral(node.moduleSpecifier)
    )
      specifier = node.moduleSpecifier.text;
    if (
      ts.isCallExpression(node) &&
      (node.expression.kind === ts.SyntaxKind.ImportKeyword ||
        (ts.isIdentifier(node.expression) && node.expression.text === 'require'))
    ) {
      const first = node.arguments[0];
      assert.ok(first && ts.isStringLiteral(first), 'Import dynamique non analysable : ' + file);
      specifier = first.text;
    }
    if (specifier) {
      importCount++;
      const dependency = [...workspaces.keys()].find(
        (name) => specifier === name || specifier.startsWith(name + '/'),
      );
      if (dependency) {
        assert.notEqual(
          workspaces.get(dependency).group,
          'apps',
          'Import inter-application : ' + file,
        );
        if (dependency !== owner.manifest.name) {
          assert.ok(
            owner.manifest.dependencies?.[dependency] ||
              owner.manifest.devDependencies?.[dependency],
            'Dépendance workspace non déclarée : ' + file + ' -> ' + dependency,
          );
        }
      }
      if (specifier === '@carter-family/database' || specifier.startsWith('@prisma/')) {
        const serverSide =
          owner.manifest.name === '@carter-family/website' &&
          file.startsWith(path.join(owner.directory, 'src', 'server') + path.sep);
        assert.ok(
          serverSide || owner.manifest.name === '@carter-family/database',
          'Import database interdit : ' + file,
        );
      }
      if (specifier.startsWith('.')) {
        const target = path.resolve(path.dirname(file), specifier);
        assert.ok(
          target.startsWith(owner.directory + path.sep),
          'Import relatif traversant les frontières : ' + file,
        );
      }
      if (/^\s*['"]use client['"]/.test(content)) {
        assert.ok(
          !specifier.includes('/server') &&
            !specifier.includes('/service') &&
            !specifier.startsWith('node:') &&
            specifier !== 'server-only',
          'Import serveur dans un composant client : ' + file,
        );
      }
    }
    ts.forEachChild(node, check);
  }
  check(source);
  if (/^\s*['"]use client['"]/.test(content)) {
    assert.ok(
      !/process\.env\.(?!NEXT_PUBLIC_)\w+/.test(content),
      'Secret dans un composant client : ' + file,
    );
  }
}
process.stdout.write(
  'Frontières OK : ' +
    workspaces.size +
    ' workspaces, graphe acyclique, ' +
    importCount +
    ' imports analysés.\n',
);
