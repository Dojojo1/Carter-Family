import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  BACKUP_TABLES,
  decodeSnapshot,
  encodeSnapshot,
  forgottenTables,
  snapshotPath,
  type Snapshot,
} from '../src/server/backup';
import { pushBackup, readBackupConfig } from '../src/server/backup-github';

const TOKEN = 'github_pat_' + 'x'.repeat(30);

describe('backup content', () => {
  it('covers every table of the schema', () => {
    expect(forgottenTables()).toEqual([]);
  });

  it('round-trips a snapshot and names it by date', () => {
    const snapshot = {
      version: 1,
      createdAt: '2026-12-12T13:05:09.123Z',
      migration: '20261212100000_photo_bank',
      tables: Object.fromEntries(BACKUP_TABLES.map((t) => [t, []])),
    } as unknown as Snapshot;
    snapshot.tables.setting = [{ key: 'a', value: 'b' }];
    expect(decodeSnapshot(encodeSnapshot(snapshot))).toEqual(snapshot);
    expect(snapshotPath(snapshot)).toBe('sauvegardes/2026-12-12T13-05-09Z.json.gz');
  });
});

describe('backup settings', () => {
  it('needs both variables, well formed', () => {
    expect(readBackupConfig({})).toBeNull();
    expect(readBackupConfig({ BACKUP_GITHUB_REPO: 'moi/sauvegardes' })).toBeNull();
    expect(
      readBackupConfig({ BACKUP_GITHUB_REPO: 'pas un dépôt', BACKUP_GITHUB_TOKEN: TOKEN }),
    ).toBeNull();
    expect(
      readBackupConfig({ BACKUP_GITHUB_REPO: ' moi/sauvegardes ', BACKUP_GITHUB_TOKEN: TOKEN }),
    ).toEqual({ repo: 'moi/sauvegardes', token: TOKEN });
  });
});

describe('push to GitHub', () => {
  afterEach(() => vi.unstubAllGlobals());

  function fakeGitHub({ empty }: { empty: boolean }) {
    let started = !empty;
    const calls: { method: string; path: string; body?: Record<string, unknown> }[] = [];
    const json = (status: number, body: object) =>
      new Response(JSON.stringify(body), {
        status,
        headers: { 'Content-Type': 'application/json' },
      });
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: string, init: RequestInit) => {
        const path = url.replace('https://api.github.com/repos/moi/sauvegardes', '');
        const method = init.method ?? 'GET';
        const body = init.body
          ? (JSON.parse(String(init.body)) as Record<string, unknown>)
          : undefined;
        calls.push({ method, path, ...(body && { body }) });
        expect(new Headers(init.headers).get('Authorization')).toBe(`Bearer ${TOKEN}`);
        if (path === '') return json(200, { default_branch: 'main' });
        if (path === '/git/ref/heads/main')
          return started ? json(200, { object: { sha: 'c1' } }) : json(409, {});
        if (path === '/contents/README.md') {
          started = true;
          return json(201, {});
        }
        if (path === '/git/commits/c1') return json(200, { tree: { sha: 't1' } });
        if (path.startsWith('/git/trees/t1'))
          return json(200, { tree: [{ path: 'images/old' }], truncated: false });
        if (path === '/git/blobs') return json(201, { sha: `b${calls.length}` });
        if (path === '/git/trees') return json(201, { sha: 't2' });
        if (path === '/git/commits') return json(201, { sha: 'c2' });
        if (path === '/git/refs/heads/main') return json(200, {});
        return json(500, {});
      }),
    );
    return calls;
  }

  const files = (read = vi.fn(async () => new Uint8Array([1, 2, 3]))) => ({
    read,
    list: [
      { path: 'sauvegardes/x.json.gz', read },
      { path: 'images/old', read },
      { path: 'images/new', read },
    ],
  });

  it('sends only the missing files, in one commit', async () => {
    const calls = fakeGitHub({ empty: false });
    const { read, list } = files();
    const config = { repo: 'moi/sauvegardes', token: TOKEN };
    expect(await pushBackup(config, list, 'Sauvegarde')).toEqual({ sent: 2 });
    expect(read).toHaveBeenCalledTimes(2);
    const tree = calls.find((c) => c.path === '/git/trees');
    expect(tree?.body).toMatchObject({ base_tree: 't1' });
    expect((tree?.body?.tree as { path: string }[]).map((e) => e.path)).toEqual([
      'sauvegardes/x.json.gz',
      'images/new',
    ]);
    expect(calls.at(-1)).toMatchObject({ method: 'PATCH', body: { sha: 'c2' } });
  });

  it('starts a brand-new empty repository', async () => {
    const calls = fakeGitHub({ empty: true });
    await pushBackup({ repo: 'moi/sauvegardes', token: TOKEN }, files().list, 'Sauvegarde');
    expect(calls.some((c) => c.method === 'PUT' && c.path === '/contents/README.md')).toBe(true);
  });

  it('explains a refused token without showing it', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response('{}', { status: 401 })),
    );
    const error = await pushBackup({ repo: 'moi/sauvegardes', token: TOKEN }, [], 'x').catch(
      (e: Error) => e,
    );
    expect(error).toBeInstanceOf(Error);
    expect((error as Error).message).toContain('jeton GitHub refusé');
    expect((error as Error).message).not.toContain(TOKEN);
  });
});
