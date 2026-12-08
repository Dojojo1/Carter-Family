import { afterEach, describe, expect, it, vi } from 'vitest';
import type { FastifyInstance } from 'fastify';
import { parseApiConfig } from '../src/config/environment.js';
import { buildServer } from '../src/server.js';
import { createServiceGuard } from '../src/security/service-authentication.js';

const servers: FastifyInstance[] = [];
const config = parseApiConfig({ NODE_ENV: 'test', LOG_LEVEL: 'silent' });

afterEach(async () => {
  await Promise.all(servers.splice(0).map((server) => server.close()));
});

async function createServer(database?: {
  checkReadiness(): Promise<void>;
  close(): Promise<void>;
}) {
  const app = await buildServer(config, database ? { database } : {});
  servers.push(app);
  return app;
}

describe('API technique', () => {
  it('expose la santé et indique explicitement la base désactivée', async () => {
    const app = await createServer();
    const health = await app.inject('/health');
    expect(health.statusCode).toBe(200);
    expect(health.json()).toEqual({ status: 'ok', service: 'api' });
    const ready = await app.inject('/ready');
    expect(ready.statusCode).toBe(200);
    expect(ready.json()).toEqual({ status: 'ready', checks: { database: 'disabled' } });
  });

  it('sonde les dépendances activées et les ferme proprement', async () => {
    const database = {
      checkReadiness: vi.fn().mockResolvedValue(undefined),
      close: vi.fn().mockResolvedValue(undefined),
    };
    const app = await createServer(database);
    const ready = await app.inject('/ready');
    expect(ready.statusCode).toBe(200);
    expect(ready.json()).toEqual({ status: 'ready', checks: { database: 'up' } });
    expect(database.checkReadiness).toHaveBeenCalledOnce();
    await app.close();
    expect(database.close).toHaveBeenCalledOnce();
  });

  it('reste vivant mais non prêt si la base activée est indisponible', async () => {
    const database = {
      checkReadiness: vi.fn().mockRejectedValue(new Error('postgres://private-password@host/db')),
      close: vi.fn().mockResolvedValue(undefined),
    };
    const app = await createServer(database);
    const ready = await app.inject('/ready');
    expect(ready.statusCode).toBe(503);
    expect(ready.json()).toEqual({ status: 'not_ready', checks: { database: 'down' } });
    expect(ready.body).not.toContain('private-password');
    expect((await app.inject('/health')).statusCode).toBe(200);
  });

  it('autorise uniquement les origines configurées', async () => {
    const app = await createServer();
    const allowed = await app.inject({
      url: '/health',
      headers: { origin: 'http://localhost:3000' },
    });
    expect(allowed.statusCode).toBe(200);
    expect(allowed.headers['access-control-allow-origin']).toBe('http://localhost:3000');
    const denied = await app.inject({
      url: '/health',
      headers: { origin: 'https://untrusted.example' },
    });
    expect(denied.statusCode).toBe(403);
    expect(denied.headers['access-control-allow-origin']).toBeUndefined();
    expect(denied.body).not.toContain('untrusted.example');
  });

  it('normalise les erreurs sans stack ni message interne', async () => {
    const app = await createServer();
    app.get('/test-failure', () => {
      throw new Error('confidential-database-credential');
    });
    const response = await app.inject('/test-failure');
    expect(response.statusCode).toBe(500);
    expect(response.json()).toEqual({
      error: {
        code: 'INTERNAL_ERROR',
        message: 'Internal server error',
        requestId: expect.any(String),
      },
    });
    expect(response.body).not.toContain('confidential');
    expect(response.body).not.toContain('stack');
    expect((await app.inject('/missing')).json()).toMatchObject({
      error: { code: 'NOT_FOUND', message: 'Route not found' },
    });
  });

  it('génère un document OpenAPI décrivant les sondes', async () => {
    const app = await createServer();
    const response = await app.inject('/api/v1/openapi.json');
    expect(response.statusCode).toBe(200);
    expect(response.json()).toMatchObject({
      openapi: '3.1.0',
      info: { title: 'Carter Family API' },
      paths: { '/health': expect.any(Object), '/ready': expect.any(Object) },
    });
  });

  it('refuse les requêtes de service sans credential, puis accepte le Bearer attendu', async () => {
    const app = await createServer();
    const credential = 'a'.repeat(48);
    app.get('/test-service', { preHandler: createServiceGuard(credential) }, () => ({
      status: 'ok',
    }));
    expect((await app.inject('/test-service')).statusCode).toBe(401);
    expect(
      (await app.inject({ url: '/test-service', headers: { authorization: 'Bearer invalid' } }))
        .statusCode,
    ).toBe(401);
    expect(
      (
        await app.inject({
          url: '/test-service',
          headers: { authorization: 'Bearer ' + credential },
        })
      ).statusCode,
    ).toBe(200);
  });
});
