# 0039 — Vérifier les coffres : relire les registres

Statut : acceptée par l'utilisateur (2026-12-26).

## Contexte

Des armes rangées dans un coffre avec registre restaient « Sortie » : leur dépôt n'avait pas été
enregistré. Au démarrage, le bot reprend chaque salon après le dernier message enregistré
(ADR 0014) ; un message manqué au milieu (site en panne à ce moment, salon relié plus tard) n'est
donc jamais relu.

## Décision

- Bouton « Relire les registres » dans Armes (droit « Gérer objets et entrepôts »). La demande passe
  au bot par le passage de chaque minute (`rereadRegistres`), comme les autres demandes ponctuelles,
  désormais rangées dans `server/one-shot.ts`.
- Le bot relit chaque salon de coffre depuis le dernier message déjà vérifié, gardé par le site
  (`Warehouse.registreCheckedId`, `POST /api/bot/registres/checked`) ; la première fois, tout le
  salon. Les messages déjà enregistrés sont ignorés, les manqués s'ajoutent et replacent les armes
  selon leur date (un mouvement plus ancien ne déplace pas une arme, ADR 0014).

- Un mouvement déjà enregistré relu replace seulement l'arme (même règle de date) : la première
  vérification remplit ainsi le nom de qui l'a sortie (`Weapon.holderName`), lu dans le registre,
  même quand la personne n'a pas de fiche membre.

## Conséquences

Seuls les coffres reliés à un salon registre sont vérifiés : une arme rangée dans un coffre sans
registre se replace à la main. La première vérification peut prendre quelques minutes sur un long
historique.
