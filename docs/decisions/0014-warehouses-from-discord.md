# 0014 — Coffres tenus à jour depuis Discord, catégorie des nouveaux objets

Statut : acceptée par l'utilisateur (2026-12-10).

## Contexte

Les coffres devaient être créés à la main sur le site, avec l'identifiant de leur salon registre ; les
logs d'un salon inconnu étaient ignorés. La famille veut qu'ajouter ou renommer un salon
`entrepot-…` suffise. Les logs ne disent pas non plus le type d'un objet : un nouvel objet tombait
dans « Divers ».

## Décision

- Le bot envoie au site la liste des salons texte du serveur (identifiant et nom) à la connexion, puis
  après chaque salon créé, renommé ou supprimé (`PUT /api/bot/channels`, même modèle que les rôles,
  ADR 0006). Le site seul décide lesquels sont des coffres : ceux dont le nom contient `entrepot`.
- Un salon `entrepot` inconnu devient un coffre : nom lisible tiré du salon (« Entrepôt drogue 01 »),
  catégorie devinée (ADR 0013). Une ligne de registre venue d'un tel salon crée aussi le coffre.
- Un salon renommé renomme son coffre, sauf si le nom a été changé sur le site
  (`Warehouse.nameFromDiscord`). Un salon supprimé ne supprime rien : l'historique reste.
- Un objet jamais vu prend la catégorie du coffre où il apparaît pour la première fois ; sans
  catégorie de coffre, « Divers ». Le choix fait ensuite dans le Catalogue n'est jamais écrasé.

## Conséquences

Une colonne et une route de plus ; aucun nouveau droit Discord (l'intent `Guilds` couvre les salons).
Un objet rangé d'abord dans le mauvais coffre est mal classé une fois et se corrige dans le Catalogue.
