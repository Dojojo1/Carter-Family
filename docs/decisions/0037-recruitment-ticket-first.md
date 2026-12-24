# 0037 — Recrutement : le ticket d'abord, le formulaire ensuite

Statut : acceptée par l'utilisateur (2026-12-24). Remplace la partie « Formulaire » et « Ticket »
de l'[ADR 0035](0035-recruitment-tickets-welcome.md).

## Contexte

Les trois fenêtres de questions s'enchaînaient avant toute création de ticket : un candidat qui
fermait une fenêtre ou mettait plus d'une heure perdait tout. L'utilisateur veut que le ticket
s'ouvre d'abord, et qu'on puisse remplir le formulaire, l'enregistrer et le reprendre plus tard.

## Décision

- « Candidater » crée tout de suite le salon privé (candidat, rôles choisis, bot), avec un message
  d'accueil et les boutons « Remplir le formulaire » et « Fermer ». Les recruteurs ne sont pas
  mentionnés à ce moment.
- « Remplir le formulaire » (réservé au candidat, vérifié par le site) lui montre une partie à la
  fois, avec « Précédent », « Suivant » et « Remplir » (ou « Modifier ») ; une partie enregistrée
  fait passer à la suivante, la réouverture reprend à la première à compléter. Chaque partie s'ouvre préremplie et s'enregistre sur le site dès
  qu'elle est validée, même incomplète ; les formats (âge) restent vérifiés à chaque fois.
- « Envoyer ma candidature » n'est possible que si toutes les réponses obligatoires sont là. Le
  site note la date d'envoi (`submittedAt`) ; le bot poste le récapitulatif avec Accepter, Refuser
  et Fermer, et mentionne les rôles qui voient les tickets. Après l'envoi, le formulaire est figé.
- Le brouillon vit dans la candidature ouverte (`answers`), sans délai d'expiration : il part avec
  le ticket à sa fermeture. Deux adresses remplacent `/api/bot/recruitment/step` :
  `/api/bot/recruitment/start` et `/api/bot/recruitment/application` (lire, enregistrer, envoyer).

## Conséquences

La page Recrutement montre « Formulaire en cours » pour un ticket ouvert pas encore envoyé. Le salon
est nommé d'après le nom Discord (le nom RP n'est pas encore connu). La colonne `step` disparaît.
Les tickets ouverts avant ce changement sont considérés comme envoyés.
