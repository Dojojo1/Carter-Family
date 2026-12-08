import { readApiStatus } from '@/lib/api-status';

export const dynamic = 'force-dynamic';

export default async function ManagementTechnicalPage() {
  const apiStatus = await readApiStatus();
  return (
    <main className="p-6">
      <h1>Carter Family — gestion privée — contrôle technique</h1>
      <p>Application Next.js opérationnelle. API : {apiStatus}.</p>
      <p>Phase 02 : aucune fonctionnalité métier et aucune interface définitive.</p>
      <p>Page technique publique uniquement ; aucun accès privé ou rôle métier n’est activé.</p>
    </main>
  );
}
