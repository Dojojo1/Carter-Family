# 0004 — API intégrée au site, packages réduits

Statut : acceptée par l'utilisateur (2026-12-08).

## Contexte

L'API Fastify ne servait que `/health` et `/ready`, mais ajoutait un deuxième programme à déployer,
un port (4000), un CORS et un client HTTP entre deux processus. `auth`, `logger` et `api-client`
n'avaient chacun qu'un seul consommateur.

## Décision

- Supprimer `apps/api`. Le site sert l'API via ses route handlers : `/api/health`, `/api/ready`,
  `/api/auth/*`, puis les futures routes métier.
- Le code serveur du site vit dans `apps/website/src/server` : seul endroit autorisé à importer
  `@carter-family/database` (vérifié par ESLint et `check-boundaries`).
- `auth` → `apps/website/src/server` ; `logger` et `api-client` → `apps/discord-bot`.
- Le bot reste séparé et appelle l'API du site (`API_BASE_URL`, port 3000).

## Conséquences

2 applications, 2 packages applicatifs (`contracts`, `database`) + 2 de configuration.
Une seule ressource Coolify pour le web. Les permissions sont décidées côté serveur du site ;
aucun composant client n'accède à la base ni aux secrets.
