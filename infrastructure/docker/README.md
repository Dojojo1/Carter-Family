# Docker local — préparation phase 02

Le contexte de build est la racine du monorepo. Le [Dockerfile](Dockerfile) propose quatre cibles
indépendantes : website, management, api et discord-bot. Les applications tournent sous l'utilisateur
non privilégié node. Les deux applications Next utilisent la sortie standalone, avec chemins monorepo.
Les services Node utilisent pnpm deploy pour ne conserver que les dépendances de production et leurs packages.

Aucun Dockerfile ne reçoit de secret en argument de build. Le fichier [.dockerignore](../../.dockerignore)
exclut les secrets locaux et les sorties de développement. Les valeurs d'authentification sont fournies
uniquement à l'exécution ; les compilations ne nécessitent pas d'identifiants Discord.

## État de validation

Docker et Docker Compose ne sont pas disponibles dans l'environnement de préparation. Aucun conteneur
n'a été créé ou exécuté. Les fichiers sont une configuration à valider avec Docker, pas une preuve
de fonctionnement des images. Ne pas les déployer sans cette validation.

## Préparation locale ultérieure

Depuis la racine, créer si nécessaire un fichier infrastructure/docker/.env non versionné à partir de
[.env.example](.env.example). Les applications peuvent être compilées et démarrées sans mot de passe
PostgreSQL ou identifiants Discord. L'ajout explicite de [compose.database.yaml](compose.database.yaml)
exige un mot de passe PostgreSQL local ; aucune valeur par défaut faible n'est fournie.
Ne jamais afficher une sortie compose config contenant de vrais secrets.

Commandes de validation et de lancement disponibles lorsque Docker est installé :

```sh
docker compose --env-file infrastructure/docker/.env -f infrastructure/docker/compose.yaml config --quiet
docker compose --env-file infrastructure/docker/.env -f infrastructure/docker/compose.yaml --profile api --profile web build
docker compose --env-file infrastructure/docker/.env -f infrastructure/docker/compose.yaml --profile api --profile web up -d
```

Les profils sont explicites : api, web, bot ; database est dans l'overlay optionnel. Il n'y a pas de depends_on entre applications :
elles sont exécutables et redémarrables séparément. Activer api et web ensemble pour les probes serveur
des pages techniques. Le profil bot démarre uniquement le processus hors ligne, sans token Discord.

PostgreSQL n'a aucun port publié. Ajouter explicitement le fichier compose.database.yaml et le profil database,
puis fournir API_DATABASE_URL avec l'hôte postgres pour tester une base locale dans le réseau Compose :

```sh
docker compose --env-file infrastructure/docker/.env -f infrastructure/docker/compose.yaml -f infrastructure/docker/compose.database.yaml --profile database --profile api up -d
```

Sans URL, API démarre avec la
dépendance database désactivée ; /ready ne prouve alors pas une connexion à PostgreSQL.

Les ports des applications sont publiés uniquement sur 127.0.0.1. Le volume postgres-data est persistant.
Ne pas utiliser down --volumes sans autorisation : cette commande supprimerait les données locales.
Les migrations et seeds ne sont jamais exécutés automatiquement.

## Sources techniques

- [pnpm deploy](https://pnpm.io/cli/deploy) : depuis pnpm 12.2, injectWorkspacePackages n'est plus requis.
- [Image Node officielle 26.13.1-slim](https://hub.docker.com/layers/library/node/26.13.1-slim/images/sha256-519b9d98b6eaca701fd4692e984f96f20e6a441030a2ea612cb329a30c810b5f).
- [Image PostgreSQL officielle 17.11-bookworm](https://hub.docker.com/_/postgres) : existence du tag
  vérifiée par l'API Docker Hub le 2026-12-05, publication du 2026-11-05.

Les tags sont versionnés, pas latest. La validation finale devra aussi résoudre les digests d'images
et mettre à jour les correctifs de sécurité au moment du déploiement.
