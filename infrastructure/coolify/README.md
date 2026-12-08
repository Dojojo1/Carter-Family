# Compatibilité Coolify — aucun déploiement réalisé

Configurer chaque application comme une ressource indépendante. Pour un build Dockerfile,
utiliser la racine du dépôt comme contexte, infrastructure/docker/Dockerfile comme chemin
et l'une des cibles website, management, api ou discord-bot. Le lockfile est obligatoire pour
pnpm install --frozen-lockfile. Les applications doivent pouvoir être redémarrées séparément.

Une alternative est un déploiement Compose contrôlé, mais le
[Compose local](../docker/compose.yaml) n'est pas un manifeste de production prêt à publier :
ses ports sont volontairement limités à 127.0.0.1, ses origines sont locales et ses profils explicites.
Ne pas les modifier ou ouvrir les ports automatiquement sur une infrastructure existante.

## Paramètres par application

| Application    | Cible       | Port interne | Variables et contrôle                                                                                       |
| -------------- | ----------- | ------------ | ----------------------------------------------------------------------------------------------------------- |
| Site public    | website     | 3000         | API_INTERNAL_URL vers API privée ; GET /                                                                    |
| Gestion privée | management  | 3001         | API_INTERNAL_URL, NEXTAUTH_URL canonique et secrets OAuth à l'exécution ; GET /                             |
| API            | api         | 4000         | HOST=0.0.0.0, CORS_ALLOWED_ORIGINS explicites, DATABASE_URL si activée, API_SERVICE_CREDENTIAL ; GET /ready |
| Bot            | discord-bot | aucun        | API_BASE_URL privée, credential de service ; phase 02 hors ligne, aucune connexion Discord                  |

NEXTAUTH_SECRET, DISCORD_CLIENT_ID et DISCORD_CLIENT_SECRET doivent être définis uniquement dans
la ressource management lorsque l'activation OAuth est autorisée. En phase 02, ils restent absents.
Ne jamais les passer par des ARG Docker ni les préfixer NEXT_PUBLIC_. Le token Discord est distinct
du secret OAuth et du credential interservices. Aucun token n'est nécessaire au build.

## Réseau et données

PostgreSQL doit être une ressource privée, non publiée sur Internet. Définir un utilisateur applicatif
au moindre privilège et stocker la chaîne de connexion uniquement côté API et maintenance autorisée.
Le bot et les applications web ne reçoivent jamais DATABASE_URL. Les URLs publiques et internes
doivent rester distinctes. Configurer TLS et une liste CORS exacte pour les origines publiées.

Avant production : valider images et digests, healthchecks, sauvegarde/restauration, stratégie de
rollback, journalisation masquée, rotation des secrets et limites de ressources. Les migrations sont
une tâche contrôlée unique après revue, jamais une commande automatique de chaque réplique.

Aucun domaine, serveur, base distante, projet Coolify ou ressource existante n'a été modifié.
