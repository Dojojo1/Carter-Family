# 0030 — Rémunération des membres en pourcentage

Statut : acceptée par l'utilisateur (2026-12-22).

## Contexte

La famille veut rémunérer ses membres sur ce qu'ils rapportent, avec un pourcentage réglable par
type d'activité (par exemple 30 % sur la drogue, 10 % sur les braquages).

## Décision

- **Réglages > Rémunération** : quatre pourcentages (`payDrugSale`, `payTransaction`, `payHeist`,
  `payAction`, table `Setting`), 0 par défaut.
- **Prix d'achat moyen** d'un objet : total payé ÷ quantité sur les transacs « On récupère » d'un
  seul objet (un achat de plusieurs objets ne dit pas le prix de chacun) ; sans achat, le prix
  moyen saisi dans Stock. Calculé à la lecture, jamais stocké.
- Une **vente de drogue** ou une **transac (vente)** rémunère sur le bénéfice : somme reçue moins
  quantité × prix d'achat moyen (jamais négatif). Un **braquage** ou une **action** rémunère sur
  le gain. La part est partagée à égalité entre les participants, comme les gains.
- La rémunération se calcule par semaine (lundi–dimanche, Paris), affichée dans La semaine,
  Mon espace et Comptabilité > Rémunération.
- **« Payer »** (droit `accounting.manage`) recalcule le montant côté serveur, crée une sortie en
  argent sale dans la compta et une ligne **`MemberPay`** (une par membre et par semaine). Supprimer
  l'écriture dans le Journal supprime le paiement.

## Conséquences

Une table de plus, ajoutée à la sauvegarde. Le montant à payer suit les activités et les prix
d'achat jusqu'au paiement ; une fois payé, le montant reste celui du paiement.
