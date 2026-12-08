# Architecture

## Applications indépendantes

| Application | Responsabilité                                                                                   | Exclusions                                                |
| ----------- | ------------------------------------------------------------------------------------------------ | --------------------------------------------------------- |
| website     | Site public Next.js App Router ; port local réservé 3000                                         | Administration, commandes Discord, accès direct à la base |
| management  | Espace privé Next.js App Router ; port local réservé 3001                                        | Couplage avec website et accès direct à la base           |
| api         | Opérations métier, validation, permissions, intégrations, accès aux données ; port envisagé 3002 | Framework non choisi, aucun endpoint                      |
| discord-bot | Processus Node/TypeScript pour Discord, déployable/redémarrable seul                             | Accès direct à PostgreSQL ou Prisma                       |

L'API est le centre métier. Les deux applications web peuvent effectuer des appels serveur vers API ;
les éventuels appels navigateur nécessiteront une politique CORS et une stratégie de session validées.

## Packages

| Package           | Responsabilité et frontière                                                                                   |
| ----------------- | ------------------------------------------------------------------------------------------------------------- |
| ui                | Composants partagés réellement utilisés par les deux applications web ; aucun composant initial               |
| database          | Schéma Prisma, migrations, seeds et connexion ; API et commandes serveur de maintenance autorisées uniquement |
| contracts         | Types publics des requêtes, réponses et événements ; aucun secret                                             |
| validation        | Schémas Zod réutilisables ; aucune dépendance serveur implicite                                               |
| auth              | Futurs éléments d'authentification ; entrées client/serveur séparées à créer après choix de solution          |
| api-client        | Futur transport TypeScript vers API, erreurs, délais et politique de reprise                                  |
| logger            | Journalisation structurée et masquage ; aucune implémentation initiale                                        |
| utils             | Utilitaires génériques réellement partagés ; pas de tiroir fourre-tout                                        |
| config-eslint     | Configuration commune et restrictions d'import                                                                |
| config-typescript | Bases strictes et spécialisations Next.js/Node                                                                |

Les packages ne dépendent jamais des applications. Les packages sans code n'ont aucun export artificiel.
Les liens workspace sont ajoutés quand un consommateur réel existe ; pas de graphe spéculatif.
Les restrictions ESLint ne remplacent pas la revue des imports relatifs et des exports transitifs.
Aucun sous-chemin serveur ne doit être réexporté depuis une entrée accessible au navigateur.

## Orchestration

pnpm Workspaces découvre apps/* et packages/_. Turbo prépare les tâches et le cache,
sans rendre dépendants les cycles de vie des services. Les packages de configuration sont déjà reliés par workspace:_.
Les tâches build ont des sorties Next/dist ; dev est persistante et non mise en cache.
Les variables qui affecteront des builds devront être ajoutées explicitement à la liste env de Turbo.

## Décisions différées

Framework API, fournisseur d'authentification, permissions, contrats métier, observabilité,
hébergement précis, version PostgreSQL et modalités de packaging des bibliothèques restent à valider.
