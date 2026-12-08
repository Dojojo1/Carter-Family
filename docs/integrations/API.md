# API centrale

Framework backend **à valider avant installation**. Aucun framework présélectionné dans les dépendances.
Pas d'endpoint de démonstration ni de serveur fonctionnel.

Dossiers : modules (domaines métier), routes, middleware, integrations/discord,
config, errors, security, jobs, utils. Adapter aux conventions du futur framework.
Préfixe cible /api/v1 ; stratégie de retrait d'une version à définir avant publication.
Séparer contrôleurs, services, validation et données quand la complexité le justifie.

La validation de toutes les entrées est effectuée à la frontière API.
Les DTO publics et les schémas sont partagés via contracts/validation, pas via les modèles Prisma.
Prévoir un format d'erreur commun : code stable, message public, identifiant de corrélation
et détails de validation non sensibles. Le contrat exact reste à approuver ; aucun faux type créé.

Authentification et autorisation sur chaque opération et ressource.
CORS à liste explicite ; quotas, taille des payloads et délais à définir.
Credentials de service distincts des sessions humaines.
Les événements doivent prévoir idempotence et reprises ; voir DATA-FLOW.
Seule API et les opérations de maintenance serveur autorisées importent database.
