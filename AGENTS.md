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

- Une app web (`apps/website`, gestion sous `/gestion`), une API seule propriétaire des permissions et de la base,
  un bot qui passe par l'API.
- Aucun secret dans le code, les logs ou la doc. Valider toutes les entrées aux frontières.
- Pas de faux code ni de package spéculatif. Chercher l'existant avant d'ajouter.
- Un choix structurant = une fiche courte dans [docs/decisions](docs/decisions/README.md) avant de l'appliquer.

## Skills

À utiliser quand leur domaine correspond (lire leurs instructions natives avant) :
**apex** (planifier et exécuter une tâche complexe), **thermo-nuclear-code-quality-review** (revue de qualité),
**impeccable** et **make-interfaces-feel-better** (UX, accessibilité, finitions),
**design-taste-frontend** (conception frontend, seulement quand une direction artistique est demandée).
Suivi APEX : `.agents/apex/runs/<phase>/`.

## Avant de conclure

Lancer `pnpm build`, `pnpm typecheck`, `pnpm lint`, `pnpm format:check`, `pnpm test` et, si pertinent,
`pnpm test:e2e`, `pnpm db:validate`, `pnpm check:structure`. Ne jamais annoncer un contrôle non exécuté.
Mettre à jour [docs/STATUS.md](docs/STATUS.md) et [docs/CHANGELOG.md](docs/CHANGELOG.md).
Résumer modifications, vérifications et limites.
