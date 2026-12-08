import process from 'node:process';
import { parseApiConfig } from './config/environment.js';
import { buildServer } from './server.js';

try {
  const config = parseApiConfig(process.env);
  const app = await buildServer(config);
  for (const signal of ['SIGINT', 'SIGTERM'] as const) {
    process.once(signal, () => {
      void app.close().catch(() => {
        process.exitCode = 1;
      });
    });
  }
  await app.listen({ host: config.HOST, port: config.PORT });
} catch {
  // La configuration ou le driver peut contenir une URL secrète dans son erreur.
  process.stderr.write('API startup failed. Check the documented environment configuration.\n');
  process.exitCode = 1;
}
