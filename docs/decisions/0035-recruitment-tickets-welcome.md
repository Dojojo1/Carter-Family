# 0035 — Tickets de recrutement et messages d'accueil dans le bot

Statut : acceptée par l'utilisateur (2026-12-23). Formulaire et ouverture du ticket remplacés par
l'[ADR 0037](0037-recruitment-ticket-first.md).

## Contexte

Un autre bot (« Carter Jr ») gère les tickets de recrutement (un message à recopier et compléter)
et les messages de bienvenue et d'au revoir. L'utilisateur veut un seul bot, celui du projet, avec
un vrai formulaire, des tickets archivés sur le site et l'identifiant Discord du candidat gardé.

## Décision

- **Formulaire sur Discord** (choix de l'utilisateur) : un bouton « Ticket Recrutements » posté par
  le bot ouvre une fenêtre de questions ; Discord en permet 5 par fenêtre, d'où 3 fenêtres à la
  suite (bouton « Continuer »). Discord exige une réponse en 3 s : le bot garde les questions en
  mémoire (demandées au site) et ouvre la fenêtre aussitôt ; il envoie ensuite les réponses au site,
  qui les vérifie (âge minimum 17 ans) et les garde d'une fenêtre à l'autre (`Application`).
- **Ticket** : à la dernière fenêtre, le bot crée un salon dans la catégorie choisie, visible du
  candidat, des rôles choisis sur le site et de lui-même ; il y poste le récapitulatif (avec les
  candidatures précédentes du même compte Discord) et demande la carte d'identité en photo. Un seul
  ticket ouvert par personne.
- **Fermeture** : « Accepter » et « Refuser » sont réservés aux rôles choisis (vérifié par le site
  avec les rôles du membre envoyés par le bot) ; « Fermer » aussi au candidat. Le bot envoie au site
  les messages du salon et les photos (3 au plus, 8 Mo chacune), puis supprime le salon. Le site
  archive tout avec l'identifiant Discord ; une nouvelle candidature du même compte affiche les
  précédentes.
- **Bienvenue et au revoir** : à l'arrivée ou au départ d'un membre, le bot demande le message au
  site et le poste aussitôt : à l'arrivée la mention de la personne (seule façon de la prévenir),
  puis tout le texte dans une carte en image dessinée par le site avec `sharp` (déjà utilisé pour les photos) : photo de la banque,
  avatar Discord envoyé par le bot, titres choisis, et les polices du site livrées en TTF dans
  `apps/website/public/fonts` (le moteur d'image ne lit pas le format compressé WOFF2). Les lignes
  écrites en lettres spéciales (gothiques, cursives) gardent leur style avec trois polices libres
  (OFL) rangées au même endroit.
- **Réglages** (Réglages > Recrutement, et Arrivées et départs) : salon du bouton (« Publier le
  bouton » le fait poster), catégorie des tickets, rôles Discord qui voient les tickets (ceux liés à
  un grade), salons et textes d'accueil.
  Page **Recrutement** de la gestion (droit « Voir les candidatures ») : tickets ouverts et archives.
- Le bot ne touche jamais la base : tout passe par `/api/bot/recruitment/*` et
  `/api/bot/greetings`, avec la clé de service (ADR 0007).

## Conséquences

Le bot doit avoir sur le serveur « Gérer les salons » (créer et supprimer les tickets) et pouvoir
écrire dans la catégorie des tickets. Les questions sont fixes dans le code
(`config/recruitment-form.ts`) ; les rendre modifiables depuis le site viendra plus tard si besoin.
Carter Jr pourra être retiré une fois les tickets et l'accueil vérifiés.
