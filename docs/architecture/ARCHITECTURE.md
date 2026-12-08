# Architecture

## Applications indépendantes

| Application | Responsabilité                                                                                   | Exclusions                                            |
| ----------- | ------------------------------------------------------------------------------------------------ | ----------------------------------------------------- |
| website     | Next.js App Router, port 3000 : vitrine `/`, gestion `/gestion`, OAuth Discord `/api/auth/*`     | Accès direct à la base, logique de permissions métier |
| api         | Fastify, port 4000 : opérations métier, validation, permissions, intégrations, accès aux données | Rendu d'interface                                     |
| discord-bot | Processus Node/TypeScript pour Discord, déployable/redémarrable seul                             | Accès direct à PostgreSQL ou Prisma                   |

L'API est le centre métier. L'application web effectue des appels serveur vers API ;
les éventuels appels navigateur nécessiteront une politique CORS et une stratégie de session validées.

## Packages

| Package           | Responsabilité et frontière                                                                                   |
| ----------------- | ------------------------------------------------------------------------------------------------------------- |
| database          | Schéma Prisma, migrations, seeds et connexion ; API et commandes serveur de maintenance autorisées uniquement |
| contracts         | Schémas Zod des requêtes/réponses et types déduits ; aucun secret ni dépendance serveur                       |
| auth              | Entrées `server` (options NextAuth Discord) et `service` (credential interservices)                           |
| api-client        | Transport TypeScript vers API : erreurs, délais, validation des réponses                                      |
| logger            | Journalisation pino structurée avec masquage des secrets                                                      |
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

Décision : [ADR 0003](../decisions/0003-single-web-application.md).
