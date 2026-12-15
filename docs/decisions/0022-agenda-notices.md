# 0022 — Annonces et rappels d'agenda postés par le bot

Statut : acceptée par l'utilisateur (2026-12-15).

## Contexte

L'agenda du site garde les événements et un délai de rappel, mais rien n'était envoyé sur Discord.
L'utilisateur veut un message dès qu'un événement est créé, puis un rappel avant qu'il commence.
Le site ne parle pas à Discord : seul le bot le fait, et il ne passe que par l'API du site.

## Décision

- **Le bot vient chercher** : chaque minute, `POST /api/bot/agenda` (clé de service ; devenue
  `POST /api/bot/notices`, commune à tous les messages, avec l'ADR 0023). Le site renvoie
  les messages dus et les **marque comme remis** en les renvoyant (`Event.announcedAt`,
  `Event.remindedFor`), sous condition : un message n'est remis qu'une fois, même si deux demandes se
  croisent. Un message que Discord refuse ensuite est perdu (journalisé), jamais posté deux fois.
- **Événement famille** : annonce dès sa création, puis rappel au délai choisi (aucun si « Pas de
  rappel »), dans le **salon de l'agenda** (Réglages ; à défaut, le salon des annonces), avec le rôle
  famille mentionné. Une annonce qui tombe déjà dans la fenêtre de rappel tient lieu de rappel.
- **Événement perso** : pas d'annonce ; le rappel part en **message privé** au créateur, si son
  personnage a son compte Discord relié.
- **Événement hebdomadaire** : annoncé une fois, rappelé chaque semaine (`remindedFor` garde la
  séance déjà rappelée).
- Dates en horodatages Discord (`<t:…>`) : chacun les lit à son heure, avec le compte à rebours.
- **Le texte se règle dans la gestion** (Réglages → « Messages de l'agenda », 2026-12-15) : titre et
  texte de l'annonce et du rappel, avec des mots remplacés (`{titre}`, `{date}`, `{heure}`, `{dans}`,
  `{description}`, `{createur}`, `{semaine}`), et la couleur de la barre ; aperçu du rendu Discord.
  C'est le **site qui écrit le message** et le remet tout prêt au bot, qui ne fait que le poster et
  ajouter la mention du rôle famille. Seul ce rôle peut être mentionné : un `@everyone` écrit dans
  un modèle ne prévient personne.

## Conséquences

- Jusqu'à une minute de retard sur l'heure exacte du rappel.
- Les événements créés avant cette version ne sont pas annoncés après coup (la migration les marque
  comme annoncés) ; leurs rappels partent normalement.
- Sans salon réglé, rien de famille n'est envoyé ; une fois le salon réglé, les événements famille à
  venir pas encore annoncés le sont.
- Le bot doit pouvoir écrire dans le salon de l'agenda ; un membre qui ferme ses messages privés ne
  reçoit pas ses rappels perso.
