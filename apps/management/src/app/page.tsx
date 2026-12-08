import { createApiClient } from '@carter-family/api-client';
import { readServerEnvironment } from '@/config/environment';

export const dynamic = 'force-dynamic';

export default async function TechnicalPage() {
  const { API_BASE_URL } = readServerEnvironment();
  const client = createApiClient({ baseUrl: API_BASE_URL, timeoutMs: 1000 });
  let apiStatus = 'indisponible';
  try {
    await client.getHealth();
    apiStatus = 'disponible';
  } catch {
    // Cette page de diagnostic doit rester accessible lorsque l'API est arrêtée.
  }
  return (
    <main className="p-6">
      <h1>Carter Family — gestion privée — contrôle technique</h1>
      <p>Application Next.js opérationnelle. API : {apiStatus}.</p>
      <p>Phase 02 : aucune fonctionnalité métier et aucune interface définitive.</p>
      <p>Page technique publique uniquement ; aucun acc?s priv? ou r?le m?tier n?est activ?.</p>
    </main>
  );
}
