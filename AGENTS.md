# Carter Family — consignes permanentes

## Périmètre et langue

Monorepo privé. Noms techniques et fichiers en anglais ; documentation et échanges en français.
Ne modifier que ce projet, jamais les projets voisins. Aucun déploiement implicite.

## Autonomie — phase 02 et interventions autorisées

Travailler jusqu'à la fin du périmètre demandé sans confirmations systématiques : créer/modifier
les fichiers, installer les dépendances nécessaires à la stack validée, exécuter développement,
tests, compilations et audits, démarrer/arrêter les services locaux du projet, corriger les
incompatibilités mineures et mettre à jour la documentation.
Demander seulement pour changements majeurs de stack/architecture, suppressions importantes,
opérations destructives, dépenses, déploiements, infrastructure existante ou autre projet.
Ne contourner aucune protection native. Ne pas installer de skill supplémentaire sans demande.
La phase 02 autorise Fastify, Auth.js/Discord OAuth2 et les dépendances de la stack demandée.
Ne connecter ni bot Discord réel ni base distante ; aucune fonctionnalité métier ou direction artistique.
Seules les pages techniques minimales sont autorisées. Attendre les instructions avant phase 03.

## Skills prioritaires

Consulter les instructions natives avant usage : apex (analyse, plan, exécution et preuves),
thermo-nuclear-code-quality-review (maintenabilité et frontières), impeccable (UX et accessibilité),
design-taste-frontend (conception frontend), make-interfaces-feel-better (détails et interactions).
Leurs chemins, responsabilités et conditions sont dans [SKILLS](docs/development/SKILLS.md).
Les appliquer automatiquement si leur domaine correspond ; les skills graphiques ne donnent
pas autorité pour créer une direction artistique hors périmètre. La demande utilisateur prévaut.

## Avant chaque intervention

1. Lire ce fichier et [PROJECT-STATUS](docs/project/PROJECT-STATUS.md).
2. Consulter les documents concernés dans [README](README.md).
3. Sélectionner les skills pertinents dans [SKILLS](docs/development/SKILLS.md), vérifier leur disponibilité puis lire leurs instructions natives. Ne pas déplacer ni recopier leurs instructions.
4. Examiner l'existant et rechercher une solution déjà présente.
5. Identifier précisément les fichiers concernés et vérifier le périmètre autorisé.

## Architecture obligatoire

- website : unique application Next.js App Router (vitrine `/`, gestion `/gestion`) — ADR 0003.
- API : seule propriétaire des opérations métier, permissions et accès à PostgreSQL.
- Bot : processus indépendant ; communication via le futur package api-client, jamais directement avec la base.
- Aucun package partagé ne dépend d'une application. Aucune application n'importe une autre application.
- Pas de logique métier dans les routes ; regrouper les domaines dans des features/modules.
- Partager uniquement ce qui est réellement réutilisé ; éviter cycles, abstractions spéculatives et duplications.
- Server Components par défaut ; ajouter use client uniquement si nécessaire.
- Aucun secret ni import serveur dans le graphe client ; auth devra exposer des entrées client/serveur distinctes.

## État initial et interdictions

La phase 01 n'avait que la structure. La phase 02 (terminée le 2026-12-08) a activé les fondations techniques sans métier.
Ne pas combler les dossiers par du faux code. Ne jamais relâcher skipLibCheck ni une vérification sans ADR validé. Créer les sous-dossiers de features au besoin.
Fastify et Auth.js/Discord OAuth2 sont validés par la phase 02. Les permissions métier
et la direction artistique restent en attente. Vérifier les versions avant installation.

## Méthode de développement

Conventions : dossiers kebab-case, composants/types PascalCase, fonctions/variables camelCase,
constantes globales UPPER_SNAKE_CASE, hooks préfixés use, tests .test.ts/.test.tsx/.spec.ts.
Les conventions natives des outils prévalent.
Séparer présentation, logique métier et données. Valider toutes les entrées aux frontières.
Aucun secret dans code, logs, documents ou public. NEXT_PUBLIC_ signifie publiquement exposable.
Préserver les originaux dans assets ; seules les copies destinées à publication vont dans public.
Fichiers temporaires exclusivement dans .tmp, ignoré par Git. Ne rien créer à la racine hors architecture (contrôlé par check:structure). Historique par Git, pas par copies de code.

## Après chaque intervention

Vérifier imports, dépendances, typage, tests pertinents, classement et documentation.
Exécuter les contrôles réellement disponibles (build, typecheck, lint, format:check, test, test:e2e, db:validate, check:structure), sans déclarer un contrôle passé s'il n'est pas exécutable.
Actualiser PROJECT-STATUS et CHANGELOG. Présenter modifications, vérifications et limites.
Documenter les décisions techniques dans docs/decisions avant leur mise en œuvre.
