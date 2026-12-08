# Carter Family

Monorepo d'un site (vitrine, espace de gestion et API) et d'un bot Discord indépendant.

**Statut : phase 03 en cours** — site vitrine en place, espace de gestion et bot à construire.

## Documentation

- [Consignes (humains et IA)](AGENTS.md)
- [État du projet](docs/STATUS.md) et [historique](docs/CHANGELOG.md)
- [Architecture](docs/ARCHITECTURE.md), [sécurité](docs/SECURITY.md), [déploiement](docs/DEPLOYMENT.md)
- [Décisions](docs/decisions/README.md)

## Prérequis

Node 26.13.1 (LTS, voir `engines`) et pnpm 12.26.0 (`packageManager`).
Les scripts d'installation autorisés sont listés dans `allowBuilds` de `pnpm-workspace.yaml`.

## Commandes

| Commande                                             | Rôle                                                     |
| ---------------------------------------------------- | -------------------------------------------------------- |
| `pnpm install --frozen-lockfile`                     | Installation reproductible                               |
| `pnpm build`                                         | Compilation des 8 workspaces compilables                 |
| `pnpm typecheck` / `pnpm lint` / `pnpm format:check` | Types, lint + frontières, formatage                      |
| `pnpm test`                                          | Tests Vitest                                             |
| `pnpm test:e2e`                                      | E2E Playwright (Chromium ; démarre le site)              |
| `pnpm db:validate`                                   | Validation du schéma Prisma (sans modèle)                |
| `pnpm check:structure`                               | Contrôle d'arborescence, JSON, liens, lockfile et `.env` |
| `pnpm dev:website` / `dev:bot`                       | Développement local (port 3000 ; bot hors ligne)         |

Sans identifiants, l'OAuth Discord (`/api/auth`) répond 503 et le bot ne se connecte jamais.
Aucune base distante n'est utilisée ; `/api/ready` signale `database: disabled` sans `DATABASE_URL`.
