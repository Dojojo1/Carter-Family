# Carter Family — consignes

Lire ce fichier et [docs/STATUS.md](docs/STATUS.md) avant d'intervenir. Code en anglais, échanges et docs en français.
Ne modifier que ce projet. Aucun déploiement, connexion réelle (bot Discord, base distante) ni phase suivante sans demande.

## Autonomie

Faire sans demander : modifier les fichiers, installer les dépendances de la stack, lancer dev/tests/builds,
démarrer/arrêter les services locaux, corriger les problèmes mineurs, mettre à jour la doc.
Demander d'abord : changement de stack ou d'architecture, suppression importante, opération destructive,
dépense, déploiement, infrastructure existante, relâchement d'une vérification (`skipLibCheck`, règle lint…).

## Règles

L'architecture et ses règles sont dans [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md), la sécurité dans
[docs/SECURITY.md](docs/SECURITY.md). Les plus importantes :

- Une app web (`apps/website` : vitrine, gestion sous `/gestion`, API sous `/api`) ; seul son code serveur
  (`src/server`) décide des permissions et touche la base. Un bot qui passe par l'API du site.
- Aucun secret dans le code, les logs ou la doc. Valider toutes les entrées aux frontières.
- Pas de faux code ni de package spéculatif. Chercher l'existant avant d'ajouter.
- Un choix structurant = une fiche courte dans [docs/decisions](docs/decisions/README.md) avant de l'appliquer.

## Skills

À utiliser quand leur domaine correspond (lire leurs instructions natives avant) :
**apex** (planifier et exécuter une tâche complexe), **thermo-nuclear-code-quality-review** (revue de qualité),
**impeccable** et **make-interfaces-feel-better** (UX, accessibilité, finitions),
**design-taste-frontend** (conception frontend, seulement quand une direction artistique est demandée),
**ui-ux-pro-max** (styles, palettes, règles UX),
**gsap-react**, **gsap-core**, **gsap-timeline**, **gsap-scrolltrigger**, **gsap-plugins**, **gsap-utils**,
**gsap-performance** (animations GSAP ; gsap-frameworks seulement hors React), **dataviz** (graphiques),
**security-review** (avant une mise en ligne ou un changement d'authentification, de permissions ou d'API),
**code-review** (bugs d'un changement) et **simplify** (simplifier le code qui vient d'être écrit).
apex et thermo-nuclear-code-quality-review ne se lancent que sur demande explicite (`/apex`, `/thermo-nuclear-code-quality-review`).

## Avant de conclure

Lancer `pnpm build`, `pnpm typecheck`, `pnpm lint`, `pnpm format:check`, `pnpm test` et, si pertinent,
`pnpm test:e2e`, `pnpm db:validate`, `pnpm check:structure`. Ne jamais annoncer un contrôle non exécuté.
Mettre à jour [docs/STATUS.md](docs/STATUS.md) et [docs/CHANGELOG.md](docs/CHANGELOG.md).
Nouveau dossier ou fichier racine utilisé par la construction : mettre à jour les chemins surveillés
([infrastructure/coolify/README.md](infrastructure/coolify/README.md)) et dire à l'utilisateur quoi changer dans Coolify.
Résumer modifications, vérifications et limites.
