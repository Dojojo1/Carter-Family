# 0038 — Règlement : un bouton qui donne le rôle

Statut : acceptée par l'utilisateur (2026-12-24).

## Contexte

L'utilisateur veut un règlement sur Discord : en cliquant pour l'accepter, la personne reçoit le
rôle « Règlement » ; sans ce clic, elle ne peut pas l'avoir.

## Décision

- Réglages > Règlement : salon, rôle donné, titre, texte (4000 caractères, limite d'un encadré),
  texte et couleur du bouton. « Publier le règlement » le poste comme le bouton de recrutement :
  par la porte privée du bot (ADR 0036), sinon à son prochain passage.
- Le bouton `rules:accept` : le bot demande au site le rôle à donner (`POST /api/bot/rules`), puis
  le donne. Le site seul choisit le rôle : un bouton ne peut pas faire donner un autre rôle.
- Déjà accepté : la personne en est avertie. Réponses visibles par elle seule, effacées après 30 s.

## Conséquences

Le bot doit avoir « Gérer les rôles » et son rôle doit être au-dessus du rôle donné. Que seul ce
bouton donne le rôle se règle sur Discord (aucun autre bot ni accueil qui le donne). Le rôle n'est
pas retiré si le règlement change : republier le message suffit à le montrer.
