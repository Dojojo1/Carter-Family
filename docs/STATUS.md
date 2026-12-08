# État du projet

Dernière mise à jour : 2026-12-08.

## Objectif

Plateforme de la famille Carter (GTA RP) : site vitrine, espace de gestion réservé aux membres
(connexion Discord), API centrale et bot Discord (messages, rôles, synchronisation avec le site).

## Où on en est

| Phase | Contenu                                                                                                   | État                        |
| ----- | --------------------------------------------------------------------------------------------------------- | --------------------------- |
| 01    | Structure du monorepo                                                                                     | ✅                          |
| 02    | Fondations techniques : site, API, bot hors ligne, auth Discord conditionnelle, Prisma sans modèle, tests | ✅                          |
| 03    | Contenu, direction artistique, rôles et permissions, premières fonctionnalités                            | ⏳ en attente d'instruction |
| 04    | Bot connecté, base PostgreSQL réelle                                                                      | —                           |
| 05    | Déploiement GitHub → VPS (Coolify)                                                                        | —                           |

Phase 03 commencée : site vitrine importé depuis `carter-family-showcase` (page `/`, photos dans
`apps/website/public/images/carter`). Contenus marqués « à renseigner » à compléter.

## Dernières vérifications (2026-12-08)

`pnpm build` 8/8, `typecheck`, `lint` (+ frontières), `format:check`, `test` (40), `test:e2e` (3, Chromium),
`db:validate`, `check:structure` et `pnpm audit --prod` : tous réussis. Bot vérifié hors ligne.

## Limites connues

- Docker absent du poste : images jamais construites.
- Dépôt Git local (branche `main`), pas encore de remote GitHub.
- `next start` avertit à cause de `output: standalone` (fonctionne ; les images utilisent `server.js`).
- Plugins d'`eslint-config-next` déclarés pour ESLint ≤ 9 (fonctionnent avec ESLint 10).
- `@types/node` 25 pour le bot en attendant une mise à jour de discord.js ([ADR 0001](decisions/0001-typescript-library-checks.md)).
