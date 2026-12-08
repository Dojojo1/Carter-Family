# État du projet

Dernière intervention : 2026-12-08 — clôture de la phase 02 (fondations techniques).

## Fait

- Monorepo pnpm 12.26.0 / Turbo : trois applications (website, api, discord-bot), sept packages ; installation `--frozen-lockfile` reproductible.
- website (3000) : Next.js App Router, Tailwind ; pages techniques `/` et `/gestion` uniquement (ADR 0003).
- API Fastify (4000) : `/health`, `/ready`, `/api/v1/openapi.json`, configuration Zod, CORS restrictif, erreurs normalisées.
- Bot Discord : démarre et reste actif hors ligne, sans `login`.
- Packages contracts (schémas Zod + types), logger, api-client, auth (entrées `server` et `service`), database (pool pg paresseux).
- OAuth Discord (NextAuth 4, ADR 0002) désactivé sans identifiants (503), configuration partielle refusée.
- Schéma Prisma sans modèle, validé.
- Dockerfiles, Compose et procédure Coolify préparés (non exécutés).

## Corrections de la reprise du 2026-12-08

- Import `next-auth/providers/discord` (export sans extension), configuration auth alignée sur Next (Bundler, DOM).
- `skipLibCheck` ciblé sur les graphes Next, `false` ailleurs — [ADR 0001](../decisions/0001-typescript-library-checks.md).
- `@types/node` 25.9.12 épinglé pour le bot (incompatibilité shapeshift / Node 26).
- Erreurs de typage réelles corrigées : propriétés de paramètre (`erasableSyntaxOnly`) dans api-client,
  `error: unknown` et littéraux de réponse dans l'API, type d'environnement de `createDiscordAuthOptions`.
- Accents corrompus (`?`) restaurés dans pages, layouts, `.env.example`, commentaires et test E2E.
- Revue : masquage des logs étendu à `NEXTAUTH_SECRET` / `DISCORD_CLIENT_SECRET` (test ajouté) ;
  validation dupliquée de `API_BASE_URL` retirée du bot (déjà imposée par `createApiClient`).
- ESLint : exports par défaut nommés, règle Pages Router désactivée (App Router uniquement).
- Contrôle de structure : exige le lockfile pnpm, refuse `package-lock.json`, `yarn.lock`,
  fichiers racine hors architecture et `.env` réels.
- Prototype Vite de direction artistique (phase 03) trouvé à la racine : déplacé intact dans
  `.tmp/phase-03-prototype/` avec accord utilisateur ; `tsconfig.json` racine restauré (minimal).

## Vérifications exécutées le 2026-12-08

| Contrôle                         | Résultat                                                                 |
| -------------------------------- | ------------------------------------------------------------------------ |
| `pnpm install --frozen-lockfile` | OK, lockfile à jour                                                      |
| `pnpm build`                     | 8/8 tâches                                                               |
| `pnpm typecheck`                 | 16/16 tâches + outils                                                    |
| `pnpm lint`                      | 0 erreur, 0 avertissement ; frontières : 10 workspaces, graphe acyclique |
| `pnpm format:check`              | OK                                                                       |
| `pnpm test`                      | 8 fichiers, 40 tests                                                     |
| `pnpm test:e2e`                  | 2/2 (Chromium) avec API et website                                       |
| `pnpm db:validate`               | Schéma valide, aucun avertissement de version Node                       |
| `pnpm check:structure`           | OK                                                                       |
| `pnpm audit --prod`              | Aucune vulnérabilité connue                                              |
| Bot `start`                      | Journal « initialized without connection », reste actif                  |

Aucun service du projet ne reste lancé après les vérifications.

## Limites connues

- Docker absent du PATH : aucune image construite ni Compose exécuté.
- `next start` signale un avertissement avec `output: standalone` (fonctionne ; les images utilisent `server.js`).
- Avertissement de peers : plugins de `eslint-config-next` déclarent ESLint ≤ 9 ; lint fonctionnel en ESLint 10.
- Dépôt Git local initialisé (branche main), pas encore de remote GitHub.

## Reprise

Phase 03 (métier, permissions, direction artistique) non commencée : attendre l'instruction.
Le prototype `.tmp/phase-03-prototype/` est une source possible pour la phase 03, non intégrée.
