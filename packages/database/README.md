# Base de données — phase 02

Réservé à l'API et aux opérations serveur de maintenance autorisées. Le bot et les applications
web ne doivent pas importer ce package. Aucun modèle métier, migration ou seed n'est créé.

`createDatabase(connectionString)` prépare un pool PostgreSQL paresseux. Aucune connexion
n'est ouverte avant `checkReadiness()` ; cette méthode exécute seulement `SELECT 1`, avec un
délai de connexion et de requête de deux secondes. `close()` libère le pool.
Le pool est un adaptateur de sonde technique, pas un accès métier alternatif à Prisma.

Le schéma Prisma et sa configuration sont prêts. L'URL est optionnelle pour les commandes
qui ne se connectent pas à la base ; elle doit être explicitement définie pour toute opération
de données. Le fichier `.env` local éventuel est chargé avec l'API native de Node, jamais créé
automatiquement. Aucun serveur distant n'est utilisé pour les vérifications de cette phase.

La génération du client sans modèle sera vérifiée pendant l'installation. Il ne faut jamais
ajouter un modèle artificiel uniquement pour forcer une génération. Les opérations métier
futures utiliseront Prisma et son adaptateur PostgreSQL après validation du modèle.
