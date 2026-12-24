# Coolify

Une ressource par application, build pack **Dockerfile** : contexte = racine du dépôt (`/`),
Dockerfile `/infrastructure/docker/Dockerfile`, cible (« Docker Build Stage Target ») ci-dessous.
Sans cible, Docker construit la dernière étape (le bot) et le conteneur redémarre en boucle.

| Application          | Cible         | Port | Variables et contrôle                                                                                                                                                                                                                                                                                                                                                                                        |
| -------------------- | ------------- | ---- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Site, gestion et API | `website`     | 3000 | `SESSION_SECRET`, `DATABASE_URL`, `API_SERVICE_CREDENTIAL`, connexion Discord (`SITE_URL`, `DISCORD_CLIENT_ID`, `DISCORD_CLIENT_SECRET`, `DISCORD_GUILD_ID`, `DISCORD_ACCESS_ROLE_ID`), `GESTION_OWNER` et `GESTION_OWNER_PASSWORD` (premier démarrage), sauvegarde (`BACKUP_GITHUB_REPO`, `BACKUP_GITHUB_TOKEN`), porte du bot (`BOT_ACTION_URL`, `BOT_ACTION_CREDENTIAL`, facultatives) ; `GET /api/ready` |
| Bot                  | `discord-bot` | —    | `API_BASE_URL` (URL privée du site), `API_SERVICE_CREDENTIAL`, `DISCORD_BOT_TOKEN`, `DISCORD_GUILD_ID`, `BOT_ACTION_CREDENTIAL` (facultative)                                                                                                                                                                                                                                                                |

Bot → site : passer par le réseau interne, pas par l'adresse publique (qui expire depuis le même
serveur). Dans le site, « Container naming » sur le nom fixe : le conteneur porte alors l'identifiant
de la ressource, et le bot utilise `API_BASE_URL=http://<identifiant>:3000`. Variables du bot en
« Runtime » seulement.

Site → bot ([ADR 0036](../../docs/decisions/0036-bot-private-door.md), facultatif) : dans le bot,
« Container naming » sur le nom fixe aussi, aucun domaine ni port publié. Même valeur de
`BOT_ACTION_CREDENTIAL` (≥ 32 caractères, différente de `API_SERVICE_CREDENTIAL`) dans les deux
ressources, et dans le site `BOT_ACTION_URL=http://<identifiant du bot>:3001`. Le journal du bot
affiche « Private door open for the website. » au démarrage.

Discord : intents « Message Content » et « Server Members » activés ; le bot doit voir les salons des
coffres et leurs anciens messages.

Connexion Discord ([ADR 0018](../../docs/decisions/0018-discord-login.md)) : dans le Developer
Portal, OAuth2 → Redirects, ajouter `SITE_URL/gestion/discord/retour` (exactement la même adresse).

Les secrets se saisissent dans Coolify à l'exécution : jamais en `ARG` Docker ni préfixés `NEXT_PUBLIC_`.
Le token Discord, le secret OAuth et le credential interservices sont distincts.

HTTPS : utiliser un vrai nom de domaine (enregistrement A vers le serveur, ports 80 et 443 ouverts).
Let's Encrypt limite les domaines `sslip.io` : le proxy sert alors un certificat par défaut non reconnu.

PostgreSQL : ressource privée, jamais publiée ; `DATABASE_URL` uniquement dans la ressource website.
Sauvegarde ([ADR 0021](../../docs/decisions/0021-backup-to-github.md)) : chaque jour vers 7 h vers un dépôt
GitHub privé à part. `BACKUP_GITHUB_REPO` = `propriétaire/nom` ; `BACKUP_GITHUB_TOKEN` = jeton
« fine-grained » limité à ce dépôt, permission Contents en lecture et écriture. Restauration :
cloner ce dépôt, puis `pnpm db:restore <dossier>` sur une base neuve (migrations appliquées).
Restauration sans rien télécharger sur un PC : sur le serveur, un conteneur temporaire sur le
réseau de la base (`docker run --rm -it --network coolify node:26.13.1-slim bash`), puis `git`, `pnpm`,
clone du code et du dépôt de sauvegarde (le jeton sert de mot de passe), `DATABASE_URL` interne et
`pnpm db:restore /save` ; `exit` efface tout. Faire la restauration **avant** d'ajouter les
variables `BACKUP_…` (sinon une sauvegarde vide part au démarrage) et avant le premier démarrage du
bot (il ajoute les membres, et une base qui en contient est refusée). Si la sauvegarde est plus
ancienne que le code (« Schéma différent »), revenir au commit de sa dernière migration
(`git checkout <commit>`, `pnpm install`, `prisma migrate reset --force`), restaurer, puis revenir
sur `main` et lancer `prisma migrate deploy`.
Health check de Coolify : le laisser désactivé. L'image du site ne contient ni `curl` ni `wget`, le
contrôle échouerait toujours ; vérifier à la main `SITE_URL/api/ready`.
Avant production : rollback, rotation des secrets, limites de ressources.
Migrations : appliquées toutes seules au démarrage du site quand `DATABASE_URL` est présente
(`prisma migrate deploy`, [ADR 0015](../../docs/decisions/0015-migrations-on-start.md)) ; une
migration qui échoue arrête le démarrage, visible dans les journaux du déploiement.

## Chemins surveillés (« Watch paths »)

Pour qu'un push ne redéploie que ce qui a changé, chaque application liste ses chemins
(un par ligne). Un changement de documentation seule ne redéploie rien ; un changement dans
`packages/`, le Dockerfile ou les fichiers racine redéploie les deux.

Site :

```text
apps/website/**
packages/**
infrastructure/docker/**
package.json
pnpm-lock.yaml
pnpm-workspace.yaml
turbo.json
```

Bot :

```text
apps/discord-bot/**
packages/**
infrastructure/docker/**
package.json
pnpm-lock.yaml
pnpm-workspace.yaml
turbo.json
```

Tout nouveau dossier ou fichier racine utilisé par la construction (Dockerfile, `turbo`, `pnpm`)
doit être ajouté ici **et** dans Coolify, sinon sa modification ne redéploie rien.
