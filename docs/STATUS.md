# État du projet

Dernière mise à jour : 2026-12-15.

## Objectif

Plateforme de la famille Carter (GTA RP) : site vitrine, espace de gestion réservé aux membres
(connexion Discord), API intégrée au site et bot Discord (messages, rôles, synchronisation avec le site).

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
Intro brouillée (vieille télé), traversée photo, titre décodé, menu discret et fondu des chapitres en place.
API fusionnée dans le site et packages réduits ([ADR 0004](decisions/0004-api-in-website.md)).
Espace de gestion : connexion par compte, grades et autorisations cochables, liste des membres
([ADR 0005](decisions/0005-management-accounts.md)).
Plan produit validé ([PLAN.md](PLAN.md)). Faits : grades tirés des rôles Discord
([ADR 0006](decisions/0006-grades-from-discord-roles.md)) ; onglets Stock, Armes, Mes actions, Braquages, La semaine,
Comptabilité, Mon espace, Agenda et Réglages ([ADR 0007](decisions/0007-stock-activities-accounting.md)).
Le bot annonce les événements famille et envoie les rappels d'agenda ([ADR 0022](decisions/0022-agenda-notices.md)),
puis poste le bilan du dimanche ([ADR 0023](decisions/0023-sunday-report.md)) ; textes réglables dans Réglages.
Gestion redessinée en style « noir » ([ADR 0008](decisions/0008-management-noir-style.md)).
DA « Nuit × Console », noir, chrome et or ([ADR 0012](decisions/0012-chrome-gold-night.md)).
Pistes néon « Tron » qui contournent le texte (`CircuitTraces`) et poussent à l'arrivée d'une page.
Barre latérale : troncs, branches et rameaux libres, en arrière-plan du menu (plus légers qu'à
l'origine). Cadres : un simple
rappel de circuit, deux troncs au plus qui entrent par un bord, avec deux branches chacun. Cadres en verre clair, photo du fond visible au travers ; date et heure rangées dans
la barre du haut du premier cadre de chaque onglet (`PageClock`).
Membres et comptes réunis, grade porté par le membre ([ADR 0016](decisions/0016-one-member-one-account.md)),
connexion avec le nom RP et plusieurs propriétaires ([ADR 0017](decisions/0017-login-with-rp-name.md)) ;
connexion par Discord avec création automatique du membre et grade du rôle le plus haut
([ADR 0018](decisions/0018-discord-login.md)) ; active en ligne depuis le 2026-12-11.
Le bot tient grades et accès à jour et coupe qui perd le rôle ([ADR 0019](decisions/0019-bot-cuts-access.md)).
Banque de photos partagée par la vitrine et le fond de la gestion, filtres de galerie et portraits
réglables depuis l'onglet « Photos » ([ADR 0020](decisions/0020-photo-bank.md)); une vue par filtre pour y
ajouter des photos depuis le PC ou la banque.
Sauvegarde automatique chaque jour vers 7 h vers un dépôt GitHub privé à part, bouton et état dans Réglages,
restauration `pnpm db:restore` ([ADR 0021](decisions/0021-backup-to-github.md)) ; active en ligne
depuis le 2026-12-12 (première sauvegarde reçue dans le dépôt privé).
Contrats garage, catégories et photos des coffres ([ADR 0013](decisions/0013-warehouse-categories-contracts.md)).
Coffres créés et renommés depuis les salons Discord `entrepot-…` ([ADR 0014](decisions/0014-warehouses-from-discord.md)).
Justifications retirées entièrement (plus de règle par objet ni de calcul d'écart) : chacun note ses actions
en cinq écrans simples ([ADR 0010](decisions/0010-self-declared-actions.md)).
Armes suivies une à une par numéro de série, catégories Labo et Argent, téléphone et identifiant en jeu des
membres ([ADR 0011](decisions/0011-weapons-by-serial.md)).
Onglet Braquages : noter un braquage et récap de la semaine. Le Classement est fondu dans La semaine (rang,
semaine passée, quotas par grade) ; l'accueil ne répète plus la comptabilité ni la liste des actions.
En local, `GESTION_SANS_CONNEXION=1` ouvre la gestion sans connexion (jamais en production).
Bot connecté au serveur Discord de la famille (rôles, salons de coffres, registres, rattrapage au démarrage), déployé sur Coolify. Dépôt sur GitHub (`Dojojo1/Carter-Family`) ; site déployé par l'utilisateur sur Coolify.

## Dernières vérifications (2026-12-09)

`pnpm build` 4/4, `typecheck`, `lint` (+ frontières), `format:check`, `test` (50), `db:validate` et
`check:structure` : tous réussis (52 tests). `test:e2e` non relancé.
Parcours « Mes actions » testé dans un navigateur en 1440 et 390 px (noter, confirmer, annuler). Synchronisation des rôles essayée en local avec
`pnpm bot:roles-demo`. Parcours de la gestion testé dans un navigateur
(connexion, refus, changement de mot de passe, membres, comptes, autorisations, déconnexion).

## Limites connues

- Pas encore fait : ping
  dans le salon perso lors d'un avertissement ; photos du site vitrine modifiables.
- Anciennes images de la gestion (`public/images/gestion`, `managementBanners`, `brandArt`) plus utilisées :
  à supprimer si l'utilisateur le confirme. Seule la page Stock a des sous-vues pour l'instant.
- Stock de départ : tant qu'aucun inventaire n'est saisi, le stock peut être négatif. Un coffre
  entier se recompte d'un coup depuis « Par coffre » → « Recompter ce coffre ».
- Bot : le format des lignes de registre n'a été testé que sur des exemples ; à vérifier sur les vrais
  logs du serveur. Au démarrage, il rattrape les registres postés depuis le dernier enregistré.
- Base locale dans `template1` : `prisma migrate dev` échoue (copie temporaire qui hérite des tables) ;
  migrations écrites avec `prisma migrate diff` puis appliquées par `prisma migrate deploy`.
- Docker absent du poste : image construite seulement par Coolify, jamais en local.
- Image Docker avec Prisma construite seulement par Coolify, jamais en local ; les migrations
  s'appliquent au démarrage du site ([ADR 0015](decisions/0015-migrations-on-start.md)).
- Le jeton de sauvegarde expire (au plus un an) : Réglages affiche alors l'erreur, il faudra le refaire.
- Base locale `prisma dev` : une seule connexion, donc arrêter le site avant `pnpm gestion:owner`.
- HTTPS non valide sur l'adresse `sslip.io` : un vrai nom de domaine est nécessaire.
- `next start` avertit à cause de `output: standalone` (fonctionne ; les images utilisent `server.js`).
- Plugins d'`eslint-config-next` déclarés pour ESLint ≤ 9 (fonctionnent avec ESLint 10).
- `@types/node` 25 pour le bot en attendant une mise à jour de discord.js ([ADR 0001](decisions/0001-typescript-library-checks.md)).
