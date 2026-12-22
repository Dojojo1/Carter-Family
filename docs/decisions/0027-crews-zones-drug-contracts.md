# 0027 — Groupes, zones et contrats drogue

Statut : acceptée par l'utilisateur (2026-12-22).

## Contexte

La famille loue des zones de vente à d'autres groupes et fait des transacs avec eux. Les noms se
retapaient à chaque fois, différemment selon qui notait, et rien ne reliait un groupe à ses zones
ni à ses transacs.

## Décision

- **Deux tables partagées, `Crew` (groupe) et `Zone`**, en base : tout le monde voit les mêmes noms.
  Un nom s'enregistre tout seul la première fois qu'il sert ; un nom déjà connu est retrouvé sans
  tenir compte des majuscules ni des accents (pas de doublon « Ballas » / « ballas »).
- **Contrats → onglet « Drogue »** : un groupe, une zone, un prix par semaine ou au total, début,
  fin facultative, membre qui suit, statut et notes. L'onglet garage ne change pas.
- **Transac : groupe obligatoire.** « Noter une action » demande « Avec quel groupe ? » ; les groupes
  connus s'affichent en boutons pendant la frappe. L'action garde le lien vers le groupe et son nom
  en clair (`label`), pour l'historique et l'affichage.
- **Contrats → onglet « Groupes »** : une fiche par groupe (zones louées en cours, contrats, transacs,
  total d'argent, dernière transac) et la liste des zones.
- **Corriger une erreur**, réservé à `contracts.manage`, dans le cadre de gestion de l'onglet
  Groupes : renommer, fusionner un groupe ou une zone dans un autre (tout ce qui y est lié suit),
  supprimer un nom qui n'est plus utilisé. Un nom encore utilisé se fusionne au lieu d'être
  supprimé : l'historique n'est jamais perdu.

## Conséquences

Trois tables et une colonne (`Activity.crewId`), ajoutées à la sauvegarde. Les permissions
`contracts.*` couvrent désormais tous les contrats et les groupes.
