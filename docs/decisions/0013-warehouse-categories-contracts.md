# 0013 — Catégories et photos des coffres, contrats garage

Statut : acceptée par l'utilisateur (2026-12-10).

## Contexte

La famille range ses coffres par usage (drogue, récolte, labo, nourriture, utilitaire) ; leurs salons
Discord suivent la forme `entrepot-drogue-01` (avec des émojis devant). Elle veut voir le stock par
catégorie, reconnaître chaque coffre à sa photo, et noter les contrats passés avec des garages.

## Décision

- `Warehouse.category` (facultatif, même liste que les objets, plus « Nourriture ») : choisie sur le
  site, sinon devinée une fois depuis le nom du salon envoyé par le bot (`channelName`, facultatif dans
  le contrat du bot). Le choix fait sur le site n'est jamais écrasé.
- `Warehouse.imageId` : une photo par coffre, stockée en base comme les photos de profil (table `Image`,
  servie aux comptes connectés seulement, 10 Mo au plus, PNG/JPEG/WebP vérifiés).
- Nouveau modèle `Contract` (garage, membre responsable, montant, début, fin, statut, notes, photo) et
  un onglet « Contrats » ; droits `contracts.view` et `contracts.manage`, cochables par grade.

## Conséquences

Une migration ; aucun service de fichiers en plus. Sans nom de salon reconnu, un coffre reste « Sans
catégorie » jusqu'à ce qu'on la choisisse.
