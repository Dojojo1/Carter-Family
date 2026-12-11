# 0018 — Connexion par Discord

Statut : acceptée par l'utilisateur (2026-12-11). Remplace [0002](0002-auth-library-version.md).
Complète [0006](0006-grades-from-discord-roles.md) et [0017](0017-login-with-rp-name.md).

## Contexte

Les membres doivent entrer d'un clic avec leur compte Discord, sans mot de passe, s'ils ont le rôle
d'accès de la famille ; leur grade suit leurs rôles. `next-auth` était installé depuis la phase 02 mais
jamais branché aux comptes de la gestion, qui ont leur propre session.

## Décision

- **OAuth2 Discord écrit directement** (`src/server/discord-login.ts`), sans bibliothèque : `next-auth`,
  sa route et `NEXTAUTH_*` sont retirés. Scopes `identify guilds.members.read` ; un seul appel
  (`/users/@me/guilds/{serveur}/member`) donne l'ID, le surnom et les rôles. Le jeton Discord n'est
  ni stocké ni journalisé. Protection CSRF par un `state` aléatoire en cookie `httpOnly` (10 min).
- **Accès** : il faut être sur le serveur et avoir le rôle `DISCORD_ACCESS_ROLE_ID`, propriétaires
  compris. Sinon, refus.
- **Compte** : le membre est retrouvé par son ID Discord (`Member.discordUserId`). Sinon, membre et
  compte sont créés : nom RP = surnom sur le serveur (sinon nom Discord), suffixé « 2 », « 3 »… s'il
  est déjà pris. Le compte reçoit un mot de passe inconnu (connexion Discord seulement, un gestionnaire
  peut lui en donner un). La session ouverte est la session habituelle de la gestion.
- **Grade** : à chaque connexion, le rôle Discord le plus haut relié à un grade. Sans rôle relié, un
  grade venu de Discord est retiré ; un grade donné à la main sur le site est gardé.
- **Mot de passe** : la connexion nom RP + mot de passe reste, à côté.
- Variables du site : `DISCORD_CLIENT_ID`, `DISCORD_CLIENT_SECRET`, `DISCORD_GUILD_ID`,
  `DISCORD_ACCESS_ROLE_ID`, `SITE_URL` (adresse publique, pour l'adresse de retour
  `SITE_URL/gestion/discord/retour`). Une seule manquante ou invalide : bouton Discord masqué.

## Conséquences

- Perdre le rôle empêche la prochaine connexion Discord mais ne coupe pas une session déjà ouverte :
  la coupure immédiate par le bot est la prochaine étape.
- `skipLibCheck` ciblé de l'[ADR 0001](0001-typescript-library-checks.md) : à réévaluer sans
  `next-auth`.
