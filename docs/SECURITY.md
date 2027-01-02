# Sécurité et permissions

## Secrets

- Jamais de secret dans Git, logs, captures, documentation ou `public/`. Seuls les `.env.example` sont versionnés
  (`pnpm check:structure` refuse un vrai `.env`).
- `NEXT_PUBLIC_` = public. Les secrets restent côté serveur.
- Secrets distincts : token du bot, secret OAuth Discord, credential interservices
  (`API_SERVICE_CREDENTIAL`, ≥ 32 caractères), `DATABASE_URL`, jeton de sauvegarde
  (`BACKUP_GITHUB_TOKEN`, limité au dépôt de sauvegarde).
- Porte privée du bot (ADR 0036) : réseau interne seulement, jamais publiée, clé dédiée
  `BOT_ACTION_CREDENTIAL` comparée en temps constant, corps limité à 12 Mio et vérifié par contrat ;
  une seule action (poster dans un salon du serveur). La clé du bot Discord reste dans le bot.
- Le logger du bot masque ces clés ; les erreurs ne renvoient ni stack ni valeur reçue.

## Mesures en place

- Gestion : comptes créés par un gestionnaire, mots de passe scrypt, session en cookie `httpOnly` signé
  (`SESSION_SECRET`), droits relus en base à chaque requête, essais de connexion limités.
- En local seulement, `GESTION_SANS_CONNEXION=1` ouvre la gestion sans connexion avec le premier compte
  propriétaire ; ignoré dès que `NODE_ENV` vaut `production` (`next build`/`next start`, Coolify).
- Connexion Discord ([ADR 0018](decisions/0018-discord-login.md)) : OAuth2 code, scopes `identify` et
  `guilds.members.read`, `state` aléatoire en cookie `httpOnly` à usage unique (10 min), adresse de
  retour fixe tirée de `SITE_URL` (HTTPS hors local). Rôle d'accès exigé à chaque connexion, propriétaires
  compris ; jeton Discord ni stocké ni journalisé ; session habituelle de la gestion ensuite. Désactivée
  si la configuration est incomplète.
- Accès suivi par le bot ([ADR 0019](decisions/0019-bot-cuts-access.md)) : rôle perdu ou serveur
  quitté → `accessRevokedAt`, session refusée dès la requête suivante et connexion refusée (sauf
  propriétaire).
- API (routes `/api` du site) : même origine que le site, erreurs sans détail ni valeur reçue.
- Sauvegarde ([ADR 0021](decisions/0021-backup-to-github.md)) : toutes les données, empreintes des mots
  de passe comprises, partent dans un dépôt GitHub **privé** à part, jamais dans le dépôt du code (public).
  Bouton réservé aux propriétaires ; les erreurs affichées ne contiennent jamais le jeton. La restauration
  refuse une base qui a déjà des comptes ou des membres.
- Notes privées ([ADR 0040](decisions/0040-group-management.md)) : droit `notes.private` vérifié avant de les
  lire, de les écrire ou de les supprimer ; donné à aucun grade par défaut. Elles partent dans la sauvegarde.
- Comparaison du credential de service en temps constant ; refus si absent ou trop court.

## Permissions (à définir en phase 03)

Aucun rôle métier n'existe encore. Principes obligatoires :

- Refus par défaut, moindre privilège, vérification côté API de chaque opération et ressource.
- Masquer un bouton n'est pas une protection ; une origine CORS ou un token Discord n'est pas une autorisation.
- Identités séparées pour les humains (session Discord) et le bot (credential de service).
- Prévoir les tests de refus avec chaque permission.

## Webhooks

Aucun pour l'instant. Si besoin : signature vérifiée avant traitement, protection anti-rejeu, idempotence.

- Routes du bot (`/api/bot/*`) : credential de service obligatoire, corps de 64 Kio au plus, contrat validé.
- Photos de profil : 10 Mo au plus, format reconnu à ses octets (PNG, JPEG, WebP), servies avec `nosniff`
  et seulement aux comptes connectés.
- Banque de photos ([ADR 0020](decisions/0020-photo-bank.md)) : droit `photos.manage`, 20 Mo par
  photo, format reconnu à ses octets puis recompressé (métadonnées retirées). Ses images et celles des
  portraits sont publiques (vitrine) ; toute autre image de `/api/images` exige une session, vérifiée
  avant de lire ses octets. Rien de ce qui doit rester interne ne va dans la banque.
