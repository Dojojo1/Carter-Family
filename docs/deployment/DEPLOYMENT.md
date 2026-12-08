# Déploiement futur

Aucun conteneur fonctionnel, image Docker, service PostgreSQL ou déploiement Coolify créé.

Unités de déploiement séparées : website (vitrine + gestion), API, bot, PostgreSQL.
Un redémarrage du bot ne doit pas redémarrer les applications web.
Les Dockerfiles iront dans infrastructure/docker et les procédures Coolify dans infrastructure/coolify.
Le contexte de build futur devra être la racine du monorepo afin d'inclure les packages partagés
et le lockfile approuvé. Next est préparé avec output standalone, mais la copie des fichiers
statiques/public et le traçage monorepo devront être vérifiés au moment des images.

Séparer développement/production : secrets, réseaux, URLs et bases distincts.
Seuls les points d'entrée publics validés seront exposés ; PostgreSQL restera privé.
Prévoir TLS, healthchecks, arrêt propre et politique de redémarrage indépendante.
Les migrations seront un travail contrôlé unique, pas une course entre réplicas.
Sauvegarde/restauration, observabilité, rollback et durées de rétention sont en attente.
Aucune commande de déploiement n'est fournie comme prête à exécuter.
