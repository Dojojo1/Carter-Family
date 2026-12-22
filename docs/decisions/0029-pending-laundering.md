# 0029 — Blanchiment au taux, en cours puis validé

Statut : acceptée par l'utilisateur (2026-12-22).

## Contexte

Un blanchiment se notait avec l'argent sale donné et l'argent propre reçu, à calculer soi-même.
Souvent l'argent propre ne revient qu'après deux ou trois jours : la compta le comptait trop tôt.

## Décision

- On note l'argent sale donné et le **taux rendu** (1 à 100 %). Le site calcule l'argent propre
  (arrondi au dollar) et l'enregistre dans `cleanAmount`, comme avant.
- Nouveau champ **`pending`** sur `LedgerEntry`. Sans « Déjà reçu », le blanchiment est **en cours** :
  l'argent sale sort tout de suite de la caisse, l'argent propre et le coût ne comptent pas.
- **« Valider »** (droit `accounting.manage`) passe `pending` à faux : l'argent propre entre dans la
  caisse et le coût compte en sortie, dans la semaine de la date du blanchiment.

## Conséquences

Une colonne de plus (valeur par défaut `false` : les blanchiments déjà notés restent comptés comme
reçus, les anciennes sauvegardes se restaurent). La migration s'applique au démarrage du site.
