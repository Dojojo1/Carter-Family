import 'server-only';
import { createApiClient } from '@carter-family/api-client';
import { readServerEnvironment } from '@/config/environment';

/** Sonde technique de l'API ; la page doit rester affichable si l'API est arrêtée. */
export async function readApiStatus(): Promise<'disponible' | 'indisponible'> {
  const { API_BASE_URL } = readServerEnvironment();
  const client = createApiClient({ baseUrl: API_BASE_URL, timeoutMs: 1000 });
  try {
    await client.getHealth();
    return 'disponible';
  } catch {
    return 'indisponible';
  }
}
