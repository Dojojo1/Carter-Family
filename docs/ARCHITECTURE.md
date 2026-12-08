# Architecture

## Vue d'ensemble

```mermaid
flowchart LR
  B[discord-bot] -->|HTTP /api| W[website : vitrine /, gestion /gestion, API /api]
  W --> D[database / Prisma]
  D --> DB[(PostgreSQL)]
```

| Application        | Rôle                                                                                                  | Interdit                        |
| ------------------ | ----------------------------------------------------------------------------------------------------- | ------------------------------- |
| `apps/website`     | Next.js, port 3000 : vitrine `/`, gestion `/gestion`, API `/api/*` (santé, OAuth Discord, métier)     | Accès base hors de `src/server` |
| `apps/discord-bot` | Processus Discord.js indépendant (hors ligne sans token), envoie les rôles du serveur à l'API du site | Accès base, Prisma              |

| Package                              | Rôle                                                                        |
| ------------------------------------ | --------------------------------------------------------------------------- |
| `contracts`                          | Schémas Zod des réponses/requêtes API et types déduits (source unique)      |
| `database`                           | Schéma Prisma, connexion ; importé uniquement par `apps/website/src/server` |
| `config-eslint`, `config-typescript` | Configurations partagées                                                    |

## Règles

- Seul le code serveur du site (`src/server`, routes `/api`) décide des permissions et touche la base.
  Le bot passe par l'API du site ([ADR 0004](decisions/0004-api-in-website.md)).
- Aucun package ne dépend d'une application ; aucune application n'importe une autre (vérifié par `pnpm lint`).
- Partager seulement ce qui a plusieurs consommateurs réels ; pas de package ou dossier spéculatif.
- Pas de logique métier dans les routes : domaines dans `apps/website/src/server/<domaine>`
  et `apps/website/src/features/<domaine>`.
- Server Components par défaut ; `use client` seulement si nécessaire. Aucun secret ni import serveur côté client.
- Valider toutes les entrées aux frontières (Zod). Réessayer une écriture seulement avec clé d'idempotence.
- Bot : intents Discord minimaux, credential de service distinct du token Discord, arrêt propre.

## Conventions

Code et fichiers en anglais, documentation en français. Dossiers kebab-case, composants/types PascalCase,
fonctions camelCase, constantes UPPER_SNAKE_CASE, hooks `useX`, tests `.test.ts(x)` / `.spec.ts`.
TypeScript strict ; Node en NodeNext (imports relatifs en `.js`), Next en Bundler, alias `@/` par application.
Prettier : 2 espaces, guillemets simples, largeur 100, LF. Fichiers temporaires dans `.tmp/` uniquement.
Originaux graphiques dans `assets/`, copies publiées dans `apps/website/public/`.

## Versions clés

Node 26.13.1 LTS, pnpm 12.26.0, Next 16.5.0, React 19.3.1, TypeScript 5.9.3 (typescript-eslint exige < 6.1),
Zod 4, Prisma 7.10.1, Discord.js 14.28.1, NextAuth 4.24.15, Vitest 5, Playwright 1.65.
Exceptions documentées : [ADR 0001](decisions/0001-typescript-library-checks.md) (skipLibCheck ciblé,
`@types/node` 25 pour le bot), [ADR 0002](decisions/0002-auth-library-version.md) (Auth.js v5 en bêta).
