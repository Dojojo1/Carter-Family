# Bot Discord

Application Node/TypeScript indépendante. Aucune commande, connexion, tâche ou interaction implémentée.
Discord.js est déclaré dans le manifeste, pas installé. Aucun token réel n'est créé.

Organisation préparée : commands, events, interactions (buttons/modals/select-menus),
handlers, services, integrations, jobs, config, types et utils.
Le futur index.ts sera un point de composition léger, pas un fichier contenant toute la logique.
Il n'est pas créé vide uniquement pour remplir le dossier.

Les communications vers API passeront par api-client et les contrats partagés.
L'identifiant de service API doit être différent du token Discord, avec permissions minimales.
Éviter de demander des intents Discord privilégiés tant qu'aucune fonctionnalité ne le justifie.
Le framework d'organisation des commandes, les intents, la liste des opérations et la stratégie de
reconnexion restent à définir. Aucun enregistrement de slash command à cette étape.

Le bot devra gérer arrêt propre, annulation des requêtes, délais, reprises bornées et indisponibilité API.
La déduplication des événements entrants sera une garantie serveur ; voir DATA-FLOW et PERMISSIONS.
Redémarrage et déploiement ne doivent pas redémarrer les autres applications.
