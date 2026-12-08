# Arborescence et classement

L'arborescence complète ci-dessous correspond aux dossiers créés lors de l'initialisation.
Les dossiers vides existent localement ; Git ne les conserve pas.
La liste canonique est [project-directories.json](../../scripts/maintenance/project-directories.json).
Pour les recréer après un futur clone : `node scripts/development/create-directories.mjs`.
Cette commande native ne crée que des dossiers, sans source ou dépendance.

## Règles de classement

| Catégorie                              | Destination                                                              |
| -------------------------------------- | ------------------------------------------------------------------------ |
| Routes/layouts et conventions Next     | apps/website/src/app ou apps/management/src/app                          |
| Composants locaux                      | src/components/ui, layout ou shared de l'application                     |
| Domaine fonctionnel web                | src/features/feature-name ; sous-dossiers seulement si utilisés          |
| Hooks, services et helpers locaux      | src/hooks, services, lib, config, types, styles, utils                   |
| Composants utilisés par les deux sites | packages/ui/src                                                          |
| Contrats publics et schémas communs    | packages/contracts/src et packages/validation/src                        |
| Authentification                       | packages/auth/src ; entrées client/serveur distinctes à définir          |
| Transport vers API                     | packages/api-client/src                                                  |
| Journalisation / utilitaires communs   | packages/logger/src / packages/utils/src                                 |
| Données et migrations                  | packages/database/prisma ; connexion future dans src                     |
| Domaines backend                       | apps/api/src/modules ; contrôleurs/services/données au besoin            |
| Entrées HTTP / middleware              | apps/api/src/routes et middleware, selon framework validé                |
| Intégrations API externes              | apps/api/src/integrations ; Discord dans discord                         |
| Commandes / événements Discord         | apps/discord-bot/src/commands et events                                  |
| Interactions Discord                   | interactions/buttons, modals, select-menus                               |
| Composition du bot                     | futur src/index.ts léger ; aucun fichier vide initial                    |
| Tâches planifiées                      | jobs dans l'application responsable                                      |
| Tests unitaires                        | proches des sources, ou tests local à l'application                      |
| Tests transversaux / navigateur        | tests/integration / tests/e2e à la racine                                |
| Sources graphiques                     | assets/branding, originals ou references ; ne pas modifier les originaux |
| Fichiers publiquement servis           | public/images, icons, fonts de l'application uniquement                  |
| Scripts                                | scripts/development, maintenance ou deployment                           |
| Infrastructure future                  | infrastructure/docker et coolify                                         |
| Intermédiaires                         | .tmp/screenshots, debug, exports, generated ; ignorés par Git            |

Ne pas créer de sous-dossiers de features spéculatifs. Le dossier app n'est pas le lieu des services métier.
Les conventions natives du framework sont prioritaires.
Les emplacements natifs exigés par les skills prévalent pour leurs documents, sans copie supplémentaire.

## Dossiers réellement créés

```text
carter-family/
  .tmp/debug/
  .tmp/exports/
  .tmp/generated/
  .tmp/screenshots/
  apps/
  apps/api/
  apps/api/src/config/
  apps/api/src/errors/
  apps/api/src/integrations/discord/
  apps/api/src/jobs/
  apps/api/src/middleware/
  apps/api/src/modules/
  apps/api/src/routes/
  apps/api/src/security/
  apps/api/src/utils/
  apps/api/tests/
  apps/discord-bot/
  apps/discord-bot/src/commands/
  apps/discord-bot/src/config/
  apps/discord-bot/src/events/
  apps/discord-bot/src/handlers/
  apps/discord-bot/src/integrations/
  apps/discord-bot/src/interactions/buttons/
  apps/discord-bot/src/interactions/modals/
  apps/discord-bot/src/interactions/select-menus/
  apps/discord-bot/src/jobs/
  apps/discord-bot/src/services/
  apps/discord-bot/src/types/
  apps/discord-bot/src/utils/
  apps/discord-bot/tests/
  apps/management/
  apps/management/public/fonts/
  apps/management/public/icons/
  apps/management/public/images/
  apps/management/src/app/
  apps/management/src/components/layout/
  apps/management/src/components/shared/
  apps/management/src/components/ui/
  apps/management/src/config/
  apps/management/src/features/
  apps/management/src/hooks/
  apps/management/src/lib/
  apps/management/src/services/
  apps/management/src/styles/
  apps/management/src/types/
  apps/management/src/utils/
  apps/management/tests/
  apps/website/
  apps/website/public/fonts/
  apps/website/public/icons/
  apps/website/public/images/
  apps/website/src/app/
  apps/website/src/components/layout/
  apps/website/src/components/shared/
  apps/website/src/components/ui/
  apps/website/src/config/
  apps/website/src/features/
  apps/website/src/hooks/
  apps/website/src/lib/
  apps/website/src/services/
  apps/website/src/styles/
  apps/website/src/types/
  apps/website/src/utils/
  apps/website/tests/
  assets/branding/
  assets/originals/
  assets/references/
  docs/architecture/
  docs/decisions/
  docs/deployment/
  docs/design/
  docs/development/
  docs/integrations/
  docs/project/
  docs/security/
  infrastructure/coolify/
  infrastructure/docker/
  packages/
  packages/api-client/
  packages/api-client/src/
  packages/auth/
  packages/auth/src/
  packages/config-eslint/
  packages/config-typescript/
  packages/contracts/
  packages/contracts/src/
  packages/database/
  packages/database/prisma/
  packages/database/prisma/migrations/
  packages/database/prisma/seeds/
  packages/database/src/
  packages/logger/
  packages/logger/src/
  packages/ui/
  packages/ui/src/
  packages/utils/
  packages/utils/src/
  packages/validation/
  packages/validation/src/
  scripts/deployment/
  scripts/development/
  scripts/maintenance/
  tests/e2e/
  tests/integration/
```

## Documents permanents

- AGENTS.md
- README.md
- docs/architecture/ARCHITECTURE.md
- docs/architecture/DATA-FLOW.md
- docs/decisions/README.md
- docs/deployment/DEPLOYMENT.md
- docs/design/DESIGN.md
- docs/development/CONVENTIONS.md
- docs/development/TESTING.md
- docs/development/VERSIONS.md
- docs/development/WORKFLOW.md
- docs/integrations/API.md
- docs/integrations/DISCORD-BOT.md
- docs/integrations/WEBHOOKS.md
- docs/project/CHANGELOG.md
- docs/project/PRODUCT.md
- docs/project/PROJECT-STATUS.md
- docs/project/ROADMAP.md
- docs/security/PERMISSIONS.md
- docs/security/SECURITY.md
- docs/architecture/FILE-STRUCTURE.md
- docs/development/SKILLS.md
