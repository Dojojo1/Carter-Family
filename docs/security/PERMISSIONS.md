# Permissions

Aucun rôle métier ni permission fonctionnelle n'est défini.
Le modèle exact (RBAC, attributs ou combinaison) est en attente ; ne pas inventer de rôles.

Principes obligatoires :

- Refus par défaut et moindre privilège.
- Vérification serveur de l'opération et de la ressource, même si l'interface masque un bouton.
- Identité distincte pour utilisateurs humains et service Discord.
- Le bot ne reçoit que les données et opérations explicitement autorisées.
- Ne pas considérer une origine CORS ou la possession du token Discord comme une autorisation API.
- Les accès database sont limités à API et à la maintenance serveur explicitement autorisée.

Avant implémentation, établir la matrice acteur/opération/ressource, les règles de
révocation et d'audit, les tests de refus et les frontières entre données publiques/privées.
Aucun secret ou credential effectif n'est créé.
