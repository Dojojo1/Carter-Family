import { describe, expect, it } from 'vitest';

import { createDatabase } from '../src/index.js';

describe('database connection', () => {
  it('creates a lazy client without opening a connection', async () => {
    const database = createDatabase('postgresql://localhost:1/carter_family');
    expect(database.prisma).toBeDefined();
    await database.close();
  });

  it('rejects non-PostgreSQL connection URLs', () => {
    expect(() => createDatabase('https://localhost')).toThrow('must use PostgreSQL');
  });

  it('rejects malformed URLs without echoing them', () => {
    expect(() => createDatabase('not a url')).toThrow(
      'DATABASE_URL must be a valid PostgreSQL URL.',
    );
  });
});
