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
  ADR 0006). Le site seul décide lesquels sont des coffres : ceux dont le nom contient `entrepot`
  ou commence par `logs_` (2027-01-02 : `logs_cave1` → « Cave 1 »).
- Un salon `entrepot` inconnu devient un coffre : nom lisible tiré du salon (« Entrepôt drogue 01 »),
  catégorie devinée (ADR 0013). Une ligne de registre venue d'un tel salon crée aussi le coffre.
- Un salon renommé renomme son coffre, sauf si le nom a été changé sur le site
  (`Warehouse.nameFromDiscord`). Un salon supprimé ne supprime rien : l'historique reste.
- Un objet jamais vu prend la catégorie devinée d'après son nom : celle des objets déjà rangés qui
  commencent par le même mot, sinon un mot-clé connu (cocaïne, munition, pistolet…) ; sinon « Divers ».
  La catégorie du coffre n'est plus utilisée (2026-12-23) : on range de tout dans un coffre « Drogue »,
  et un extincteur ou une épée y finissaient en drogue. Le choix fait ensuite dans le Catalogue
  n'est jamais écrasé ; « Ranger automatiquement » applique la même devinette aux objets de Divers
  (2026-12-22).
- Un nom de registre retrouve un objet ou un membre existant sans tenir compte des majuscules ni des
  accents (« Heroine » = « Héroïne ») : pas de doublon pour une faute d'accent.
- Rattrapage : le site renvoie au bot les salons reliés à un coffre avec, pour chacun, le dernier
  message de registre déjà enregistré (tiré des mouvements, sans colonne de plus). À chaque démarrage,
  le bot lit seulement les messages postés après celui-ci (tout le salon pour un nouveau coffre), du
  plus ancien au plus récent. Le site ignore un message déjà enregistré : rien n'est compté deux fois.
- Une seule file pour toutes les lignes de registre (en direct et rattrapées), une à la fois. L'ordre
  d'arrivée n'a pas d'importance : une arme n'est déplacée que par un mouvement plus récent que le
  dernier appliqué (`Weapon.movedAt`, aussi mis à jour quand on la place à la main).
- Site en panne passagère (injoignable, trop lent ou erreur 5xx) : le bot garde la ligne et la renvoie
  toutes les 30 s, les suivantes attendent derrière elle ; l'envoi des rôles et des salons
  est lui aussi réessayé. Un refus (4xx) n'est pas réessayé. Les lignes en attente sont en mémoire :
  perdues seulement si le bot s'arrête pendant la panne du site.

## Conséquences

Une colonne et une route de plus ; aucun nouveau droit Discord (l'intent `Guilds` couvre les salons).
Le bot doit voir les salons des coffres (« Voir le salon », « Voir les anciens messages »). Au démarrage :
une petite recherche par coffre côté site, une page Discord par salon s'il a peu manqué. Le stock calculé suppose que les logs commencent quand le coffre était vide ; sinon, un
inventaire de départ corrige l'écart.
Un objet rangé d'abord dans le mauvais coffre est mal classé une fois et se corrige dans le Catalogue.
