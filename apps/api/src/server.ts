import Fastify from 'fastify';
import cors from '@fastify/cors';
import swagger from '@fastify/swagger';
import {
  jsonSchemaTransform,
  serializerCompiler,
  validatorCompiler,
} from 'fastify-type-provider-zod';
import { createDatabase } from '@carter-family/database';
import { loggerOptions } from '@carter-family/logger';
import type { ApiConfig } from './config/environment.js';
import { registerErrorHandlers } from './errors/handler.js';
import { registerTechnicalRoutes } from './routes/technical.js';
import type { DatabaseReadiness } from './routes/technical.js';

interface ServerDependencies {
  database?: DatabaseReadiness;
}

export async function buildServer(config: ApiConfig, dependencies: ServerDependencies = {}) {
  const app = Fastify({
    logger: { ...loggerOptions, level: config.LOG_LEVEL },
    bodyLimit: 1_048_576,
    requestTimeout: 15_000,
    connectionTimeout: 10_000,
    // Les identifiants de corrélation sont générés par le serveur, pas repris d'un header arbitraire.
    requestIdHeader: false,
  });
  app.setValidatorCompiler(validatorCompiler);
  app.setSerializerCompiler(serializerCompiler);
  registerErrorHandlers(app);

  await app.register(cors, {
    origin(origin, callback) {
      if (!origin || config.CORS_ALLOWED_ORIGINS.includes(origin)) {
        callback(null, true);
        return;
      }
      const error = Object.assign(new Error('Origin not allowed'), { statusCode: 403 });
      callback(error, false);
    },
    credentials: false,
    methods: ['GET', 'HEAD', 'OPTIONS'],
    allowedHeaders: ['content-type', 'authorization', 'idempotency-key'],
  });
  await app.register(swagger, {
    openapi: {
      openapi: '3.1.0',
      info: { title: 'Carter Family API', version: '1.0.0' },
      components: {
        securitySchemes: {
          serviceBearer: { type: 'http', scheme: 'bearer' },
        },
      },
    },
    transform: jsonSchemaTransform,
  });

  const database =
    dependencies.database ??
    (config.DATABASE_URL ? createDatabase(config.DATABASE_URL) : undefined);
  if (database) {
    app.addHook('onClose', async () => database.close());
  }
  registerTechnicalRoutes(app, database);
  return app;
}
