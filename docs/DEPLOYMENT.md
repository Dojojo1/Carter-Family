# Déploiement

Cible : développement local → dépôt GitHub privé → VPS avec Coolify. Site vitrine déployé par l'utilisateur sur Coolify (adresse `sslip.io`, sans HTTPS valide).

- Unités séparées : website (avec l'API), bot, PostgreSQL ; chacune redémarre sans les autres.
- Image unique multi-cibles : [Dockerfile](../infrastructure/docker/Dockerfile) (contexte = racine du dépôt,
  cibles `website`, `discord-bot`). Compose local : [compose.yaml](../infrastructure/docker/compose.yaml).
- Paramètres par ressource Coolify : [infrastructure/coolify](../infrastructure/coolify/README.md).
- PostgreSQL privé, jamais exposé ; `DATABASE_URL` uniquement pour la ressource website.
- Secrets saisis dans Coolify à l'exécution, jamais en `ARG` Docker.
- Migrations Prisma : tâche unique contrôlée, pas au démarrage de chaque conteneur.
- Avant production : vrai nom de domaine pour le TLS (Let's Encrypt limite `sslip.io`), sauvegarde/restauration testée, rollback.

Limite actuelle : Docker n'est pas installé sur le poste, les images n'ont jamais été construites.
