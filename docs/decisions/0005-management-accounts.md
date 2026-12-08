# 0005 — Comptes de gestion par identifiant et mot de passe

Statut : acceptée par l'utilisateur (2026-12-08). La connexion Discord viendra plus tard.

## Contexte

L'espace `/gestion` doit être réservé aux membres, avec des droits différents par grade RP
que le propriétaire coche lui-même. La connexion Discord est reportée.

## Décision

- Comptes créés uniquement depuis la gestion (pas d'inscription libre), mot de passe provisoire
  généré et changé à la première connexion. Empreintes scrypt salées (`node:crypto`), aucune dépendance.
- Session : cookie `httpOnly`, `SameSite=Lax`, signé HMAC-SHA256 (`SESSION_SECRET`), 12 h.
  Le compte est relu en base à chaque requête : un changement de droits s'applique aussitôt.
- Droits : liste fixe de clés (`members.view`, `members.edit`, `accounts.manage`, `permissions.manage`)
  cochées par grade. Le propriétaire (`isOwner`) a toujours tout et ne peut pas être supprimé.
- Essais de connexion limités (5 par identifiant et par 15 min, en mémoire du processus).
- Premier compte : `pnpm gestion:owner <identifiant>` (crée aussi trois grades par défaut).
- Base locale sans installation : `pnpm db:local` (serveur Prisma Postgres local).

## Conséquences

Tables `Grade`, `Account`, `Member` (migration `management_accounts`). Toute page ou action protégée
appelle `requireAccount(permission)`. En production : `SESSION_SECRET` propre à l'environnement,
`prisma migrate deploy` avant la mise en ligne. NextAuth reste pour la future connexion Discord.
