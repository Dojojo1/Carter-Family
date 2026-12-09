# 0010 — Chacun note ses actions, plus de justifications

Statut : acceptée par l'utilisateur (2026-12-09).

## Contexte

Les « justifications » (écarts entre ce qu'un membre retire et ce qu'il déclare, traités par un chef)
donnaient l'impression d'être surveillé. L'utilisateur veut que chacun note simplement ses propres
actions depuis son compte, avec un parcours très simple, utilisable sans aisance avec un ordinateur.

## Décision

- La page Activités devient « Mes actions » : un bouton ouvre un parcours en cinq écrans (quoi,
  objets, montant, avec qui, vérification). Le compte qui note est ajouté d'office aux participants
  et aux lignes d'objets.
- Retrait de l'onglet Justifications, du bloc « À justifier » de l'accueil, de la tolérance des
  réglages et du droit `justifications.manage`. Supprimer une déclaration reste possible pour son
  auteur, ou pour un grade qui écrit en comptabilité.
- Le 9 décembre 2026, tout le reste est retiré à la demande de la famille : la règle par objet
  (suivi, consommable, à rendre), la table des revues d'écarts, le réglage de tolérance, le compteur
  « En circulation » du stock et « Ce qu'il a en main » de l'espace perso (migration
  `drop_justifications`). Les armes restent suivies une par une : au coffre ou sorties (ADR 0011).

## Conséquences

Le stock continue de suivre les registres des entrepôts, sans aucun calcul d'écart par membre. L'ancien formulaire détaillé (lignes par membre, retraits
récents) disparaît.
