# 0011 — Armes suivies une par une, nouvelles catégories, fiche membre

Statut : acceptée par l'utilisateur (2026-12-09).

## Contexte

Les registres des coffres donnent un numéro de série pour chaque arme (« X a retiré 1x Poing américain
(HRR9HSYBTY) »). L'utilisateur veut savoir, arme par arme, dans quel coffre elle est ou qui l'a sortie, et à
qui elle appartient, avec un récapitulatif par modèle. Le stock garde le reste, en quantités.

## Décision

- Nouvelle table `Weapon` : modèle (un objet de catégorie arme à feu ou arme blanche), numéro de série
  (unique, facultatif tant qu'il n'est pas connu), coffre où elle est (vide = sortie), membre qui l'a sortie,
  propriétaire, note.
- Un mouvement de registre avec un numéro de série met l'arme à jour : un retrait la sort au nom du membre,
  un dépôt la range dans le coffre du registre. Une arme inconnue est créée au passage.
- Nouvel onglet « Armes » (droit « Voir le stock », modification avec « Gérer objets et entrepôts »). Les
  objets de catégorie arme n'apparaissent plus dans Stock.
- Catégories ajoutées : Labo et Argent. Fiche membre : téléphone et identifiant en jeu.
- Complément du 9 décembre 2026 : « Armes à feu » devient trois catégories, Pistolets, Fusils
  automatiques et Armes lourdes (migration `weapon_types`, les anciennes armes à feu passent en Pistolets).
  L'onglet Armes montre un type à la fois, armes regroupées par modèle et modifiables sur leur ligne ;
  le récapitulatif a sa propre vue.

- Complément du 26 décembre 2026 : les armes blanches ne sont plus suivies une par une ; elles
  sont comptées dans le Stock. Une arme sortie montre sa date de sortie ; une arme qu'aucun registre
  n'a placée est marquée « Pas dans le registre ».

## Conséquences

Une migration ajoute la table et les colonnes, sans toucher aux données existantes. Les armes déjà en coffre
avant le premier registre se saisissent à la main dans l'onglet Armes.
