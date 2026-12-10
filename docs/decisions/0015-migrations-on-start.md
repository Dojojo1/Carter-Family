# 0015 — Migrations appliquées au démarrage du site

Statut : acceptée par l'utilisateur (2026-12-10). Remplace la règle « tâche unique contrôlée » de
`infrastructure/coolify`.

## Contexte

L'image du site n'embarquait pas Prisma : impossible de créer ou mettre à jour les tables sur Coolify
sans ouvrir la base à Internet. L'utilisateur veut que ce soit automatique.

## Décision

- L'image `website` contient l'outil Prisma et les migrations (`pnpm deploy` du package `database`,
  dans `/app/database`) et OpenSSL pour le moteur de migration.
- `website-start.sh` lance `prisma migrate deploy` puis le site, seulement si `DATABASE_URL` est
  présente. Une migration qui échoue arrête le démarrage : le site ne tourne jamais sur une base à
  moitié à jour.
- Aucun seed. Le compte propriétaire est créé au démarrage du site (`src/instrumentation.ts`) si
  `GESTION_OWNER` et `GESTION_OWNER_PASSWORD` sont présentes et qu'aucun propriétaire n'existe ; il
  devra changer son mot de passe à la connexion. Ensuite ces variables sont sans effet (aucun compte
  écrasé) et peuvent être retirées. Les journaux ne contiennent ni l'identifiant ni le mot de passe.

## Conséquences

Image plus lourde (Prisma et ses dépendances). Un seul conteneur du site à la fois : `migrate deploy`
est rejouable et verrouille la base pendant qu'il tourne. Fichiers non validés avec Docker sur le poste
(Docker absent) : le premier déploiement Coolify en fait la preuve.
