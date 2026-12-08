# Carter Family

Monorepo d'un site public, d'un espace privé, d'une API et d'un bot Discord indépendants.

**Statut : phase 02 terminée — fondations techniques exécutables, sans fonctionnalité métier
ni direction artistique.** La phase 03 attend une instruction explicite.

## Points d'entrée

- [Consignes agents](AGENTS.md)
- [État et reprise](docs/project/PROJECT-STATUS.md)
- [Architecture et responsabilités](docs/architecture/ARCHITECTURE.md)
- [Arborescence réelle et classement](docs/architecture/FILE-STRUCTURE.md)
- [Flux de données](docs/architecture/DATA-FLOW.md)
- [Versions et compatibilité](docs/development/VERSIONS.md)
- [Conventions](docs/development/CONVENTIONS.md), [workflow](docs/development/WORKFLOW.md), [tests](docs/development/TESTING.md)
- [Skills disponibles](docs/development/SKILLS.md)
- [API](docs/integrations/API.md), [bot](docs/integrations/DISCORD-BOT.md), [webhooks](docs/integrations/WEBHOOKS.md)
- [Sécurité](docs/security/SECURITY.md), [permissions](docs/security/PERMISSIONS.md)
- [Design en attente](docs/design/DESIGN.md), [décisions](docs/decisions/README.md)
- [Déploiement](docs/deployment/DEPLOYMENT.md)
- [Produit](docs/project/PRODUCT.md), [roadmap](docs/project/ROADMAP.md), [historique](docs/project/CHANGELOG.md)

## Prérequis

Node 26.13.1 (LTS, voir `engines`) et pnpm 12.26.0 (`packageManager`).
Les scripts d'installation autorisés sont listés dans `allowBuilds` de `pnpm-workspace.yaml`.

## Commandes

| Commande                                                      | Rôle                                                          |
| ------------------------------------------------------------- | ------------------------------------------------------------- |
| `pnpm install --frozen-lockfile`                              | Installation reproductible                                    |
| `pnpm build`                                                  | Compilation des 10 workspaces compilables                     |
| `pnpm typecheck` / `pnpm lint` / `pnpm format:check`          | Types, lint + frontières, formatage                           |
| `pnpm test`                                                   | Tests Vitest                                                  |
| `pnpm test:e2e`                                               | E2E Playwright (Chromium ; démarre API, website, management)  |
| `pnpm db:validate`                                            | Validation du schéma Prisma (sans modèle)                     |
| `pnpm check:structure`                                        | Contrôle d'arborescence, JSON, liens, lockfile et `.env`      |
| `pnpm dev:website` / `dev:management` / `dev:api` / `dev:bot` | Développement local (ports 3000, 3001, 4000 ; bot hors ligne) |

Sans identifiants, l'OAuth Discord de management répond 503 et le bot ne se connecte jamais.
Aucune base distante n'est utilisée ; `/ready` signale `database: disabled` sans `DATABASE_URL`.
