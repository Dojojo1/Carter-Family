# 0034 — Vérification automatique des catégories du Catalogue

Statut : acceptée (2026-12-23), à la demande de l'utilisateur.

## Contexte

Le bot range un objet inconnu d'après son nom. Jusqu'au 2026-12-23, à défaut, il prenait la
catégorie de son coffre (ADR 0014) : un extincteur ou une épée sortis d'un coffre « Drogue » ont
fini en Drogue. « Ranger automatiquement » ne touche qu'aux objets de Divers.

## Décision

- `Item.categoryCheckedAt` : date à laquelle quelqu'un a choisi ou validé la catégorie (ajout ou
  modification dans le Catalogue, « C'est bon »). Vide : posée par le bot.
- Un objet est sûr s'il a été validé ou si son nom seul confirme sa catégorie (modèle d'arme,
  mot-clé). Seuls les objets sûrs servent d'exemples pour deviner les autres.
- Le Catalogue liste « À vérifier » les objets posés par le bot hors Divers dont la catégorie
  devinée d'après les objets sûrs n'est pas la leur, avec une proposition (Divers si le nom ne dit
  rien) : « Mettre dans … », « C'est bon », ou « Tout mettre comme proposé ».
- Migration `20261223120000_item_category_checked` (colonne vide pour les objets existants : tous
  passent une fois par la vérification).

- Divers se range tout seul à chaque synchronisation du bot avec le site (démarrage, salons
  changés) ; « Ranger automatiquement » reste pour le faire à la demande. Catégorie « Vêtements »
  ajoutée, et mots-clés de nourriture, vêtements, armes blanches et utilitaires (migration
  `20261223130000_clothing_category`).

## Conséquences

Au premier passage, des objets bien rangés mais au nom inconnu des mots-clés (drogues du serveur
comme « H-47 ») sont proposés en Divers : un « C'est bon » les garde pour de bon.
