import 'server-only';
import { z } from 'zod';

const environmentSchema = z.object({
  API_BASE_URL: z.url().default('http://127.0.0.1:4000'),
});

export function readServerEnvironment() {
  return environmentSchema.parse({ API_BASE_URL: process.env.API_BASE_URL });
}
