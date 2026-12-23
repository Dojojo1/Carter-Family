# 0032 — Coffres réservés à certains grades

Statut : acceptée par l'utilisateur (2026-12-23).

## Contexte

L'utilisateur veut cacher certains coffres : seuls les grades choisis les voient, les autres ne
doivent rien en deviner.

## Décision

- Chaque coffre porte la liste des grades qui le voient (`Warehouse.allowedGradeIds`, liste
  d'identifiants dans la ligne du coffre : sauvegardée avec lui). Liste vide : tout le monde. Le
  propriétaire voit toujours tout. Un compte sans grade ne voit que les coffres ouverts à tous.
- Réglé dans Stock > Gérer les coffres (cases à cocher par grade), par ceux qui gèrent le stock et
  voient déjà le coffre.
- Caché **totalement** pour les autres : le coffre, son stock (Stock général, Alertes, Par coffre,
  stock de drogue de Mes actions), ses mouvements et les armes rangées dedans. Les armes sorties
  restent visibles.
- Le filtre est décidé côté serveur (`server/warehouse-access.ts`) : pages et actions. Une action
  sur un coffre invisible (recompter, saisir, photo, modifier, supprimer, ranger une arme, effacer
  un mouvement) est refusée comme si le coffre n'existait pas.
- Le rapport de la semaine (posté sur Discord) ne compte que les coffres ouverts à tous.
- Les registres Discord ne changent pas : le bot enregistre tous les coffres ; l'accès aux salons
  se règle sur Discord.

## Conséquences

Un grade supprimé laisse son identifiant dans la liste, sans effet. La photo d'un coffre caché
n'est pas servie aux grades qui ne le voient pas (`/api/images` répond « introuvable »).
