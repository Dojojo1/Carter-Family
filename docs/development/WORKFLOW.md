# Workflow

## Préparer

Lire AGENTS et PROJECT-STATUS ; consulter la documentation ciblée et les skills pertinents.
Confirmer la portée à partir de la demande existante, inspecter les fichiers et rechercher les réutilisations.
Travailler exclusivement dans carter-family, jamais dans les projets voisins.

## Modifier

Effectuer des changements limités et vérifiables. Ne pas installer, mettre à jour ni exécuter des services externes implicitement.
Une nouvelle dépendance doit être motivée, vérifiée côté engines/peers et soumise à validation avant installation.
Ne pas utiliser latest aveuglément. Documenter les décisions structurantes avant implémentation.
Ne pas introduire d'interface ou fonctionnalité tant que l'étape correspondante n'est pas demandée.

## Vérifier et conclure

Aujourd'hui : contrôle natif de structure, JSON et liens internes Markdown.
Après installation et ajout de code : formatage, lint, typage, tests ciblés puis build approprié.
Éviter de présenter une tâche Turbo sans consommateur comme une vérification du code.
Actualiser PROJECT-STATUS et CHANGELOG ; indiquer commandes exécutées, résultats et contrôles indisponibles.
Captures/debug/exports intermédiaires dans .tmp uniquement.

Git n'est pas initialisé par cette intervention ; aucun dépôt distant ni commit n'est créé.
À l'initialisation Git future, les dossiers vides ne seront pas suivis : utiliser la commande
de recréation documentée dans FILE-STRUCTURE, pas des fichiers source de remplissage.
