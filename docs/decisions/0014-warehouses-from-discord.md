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
- Historique : le site renvoie au bot les salons reliés à un coffre ; à chaque démarrage, le bot relit
  tout l'historique de ces salons (et d'un nouveau coffre dès qu'il apparaît) et envoie les lignes de
  registre du plus ancien au plus récent. Le site ignore un message déjà enregistré : rien n'est compté
  deux fois.

## Conséquences

Une colonne et une route de plus ; aucun nouveau droit Discord (l'intent `Guilds` couvre les salons).
Le bot doit voir les salons des coffres (« Voir le salon », « Voir les anciens messages »). Relire tout
l'historique à chaque démarrage coûte quelques requêtes par message déjà connu : acceptable à la taille
d'une famille. Le stock calculé suppose que les logs commencent quand le coffre était vide ; sinon, un
inventaire de départ corrige l'écart.
Un objet rangé d'abord dans le mauvais coffre est mal classé une fois et se corrige dans le Catalogue.
