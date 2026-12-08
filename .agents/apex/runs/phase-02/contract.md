# Contrat APEX — phase 02

Objectif : quatre applications exécutables et compilables indépendamment, API Fastify sur 4000,
pages techniques Next sur 3000/3001, bot démarrable hors ligne, packages utiles, Prisma sans modèle métier,
auth Discord conditionnelle sans identifiants réels, Docker/Coolify préparés, preuves et documentation.
Non-objectifs : métier, direction artistique, connexion Discord, base distante, déploiement, autres projets.
Autorité : installation et services locaux autorisés explicitement ; aucune action externe.
Risque : élevé (frontières auth/secrets), revue indépendante et tests négatifs requis.
Baseline : 68 fichiers de phase 01, pas de dépôt Git dans le projet ou son parent, aucun node_modules/lockfile.
Environnement : Windows PowerShell, Node 26.13.1 LTS, npm 11.20.0, Python 3.14.5, Docker absent du PATH.
Le script apex-state.py ne fonctionne pas sur Windows (import fcntl) ; suivi manuel dans son emplacement natif,
sans modifier le skill. Les captures et sorties intermédiaires restent dans .tmp.
Preuves : lint, types, format, tests techniques, builds, probes HTTP et E2E ; Docker si disponible.
Arrêt : aucun échec introduit connu non résolu ; limites externes explicitement classées.
