# Coolify

Une ressource par application, build pack **Dockerfile** : contexte = racine du dépôt (`/`),
Dockerfile `/infrastructure/docker/Dockerfile`, cible (« Docker Build Stage Target ») ci-dessous.
Sans cible, Docker construit la dernière étape (le bot) et le conteneur redémarre en boucle.

| Application          | Cible         | Port | Variables et contrôle                                                                                                                          |
| -------------------- | ------------- | ---- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| Site, gestion et API | `website`     | 3000 | `SESSION_SECRET`, `DATABASE_URL`, `API_SERVICE_CREDENTIAL`, `GESTION_OWNER` et `GESTION_OWNER_PASSWORD` (premier démarrage) ; `GET /api/ready` |
| Bot                  | `discord-bot` | —    | `API_BASE_URL` (URL privée du site), `API_SERVICE_CREDENTIAL` ; hors ligne pour l'instant                                                      |

Les secrets se saisissent dans Coolify à l'exécution : jamais en `ARG` Docker ni préfixés `NEXT_PUBLIC_`.
Le token Discord, le secret OAuth et le credential interservices sont distincts.

HTTPS : utiliser un vrai nom de domaine (enregistrement A vers le serveur, ports 80 et 443 ouverts).
Let's Encrypt limite les domaines `sslip.io` : le proxy sert alors un certificat par défaut non reconnu.

PostgreSQL : ressource privée, jamais publiée ; `DATABASE_URL` uniquement dans la ressource website.
Avant production : sauvegarde/restauration testée, rollback, rotation des secrets, limites de ressources.
Migrations : appliquées toutes seules au démarrage du site quand `DATABASE_URL` est présente
(`prisma migrate deploy`, [ADR 0015](../../docs/decisions/0015-migrations-on-start.md)) ; une
migration qui échoue arrête le démarrage, visible dans les journaux du déploiement.
