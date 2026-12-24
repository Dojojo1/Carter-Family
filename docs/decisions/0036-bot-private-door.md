# 0036 — Porte privée du bot pour les actions du site

Statut : acceptée par l'utilisateur (2026-12-24).

## Contexte

Le site ne sait pas joindre le bot : c'est le bot qui lui demande, chaque minute, ce qu'il doit
poster. Un clic sur « Publier le bouton » ou « Envoyer un test » attend donc jusqu'à une minute, sans
résultat affiché. L'utilisateur veut un envoi immédiat depuis le site, avec la réussite ou l'erreur
affichée, sans interrogation régulière, et sans donner la clé du bot au site.

## Décision

- Le bot ouvre une petite porte HTTP (`BOT_ACTION_PORT`, 3001 par défaut), joignable seulement par
  le réseau interne de Docker, jamais publiée. Le site y envoie ses ordres avec une clé dédiée
  (`BOT_ACTION_CREDENTIAL`, différente de celle du sens bot → site) ; le bot vérifie la clé, la
  taille et le contrat, agit avec discord.js et répond aussitôt : posté (salon, message) ou refus
  (salon introuvable, droit manquant, erreur de Discord).
- Chaque ordre porte un numéro unique transmis à Discord (`nonce` avec `enforce_nonce`) : un même
  ordre reçu deux fois ne publie qu'une fois.
- Bot injoignable : le site retombe sur l'ancien chemin (le bot le poste à son prochain passage) et
  le dit. Sans les deux variables, tout fonctionne comme avant.
- Première étape : bouton de recrutement et tests d'arrivée et de départ. Ensuite, une à une :
  effacements, avertissements, agenda ; la demande de chaque minute disparaîtra à la fin.

## Écartés

- Redis, RabbitMQ : un service de plus pour un seul VPS et un seul bot ; à reconsidérer seulement
  avec plusieurs copies du même bot ou du site.
- Ligne ouverte en permanence (WebSocket) : Next.js ne la garde pas sans serveur à part.
- Le site qui poste lui-même avec la clé du bot : la clé serait exposée en cas de faille du site.

## Conséquences

- Le bot a désormais une porte, interne et protégée par clé ; elle ne permet que les actions prévues.
- Coolify : la clé dans les deux ressources, un nom fixe pour le conteneur du bot, et
  `BOT_ACTION_URL` dans le site.
