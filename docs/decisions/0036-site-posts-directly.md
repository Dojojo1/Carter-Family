# 0036 — Le site poste lui-même le bouton de recrutement et les tests

Statut : acceptée par l'utilisateur (2026-12-24).

## Contexte

« Publier le bouton » et « Envoyer un test » (Réglages > Recrutement) passaient par le bot, qui
demande au site chaque minute s'il a des messages à poster : jusqu'à une minute d'attente après le
clic. L'utilisateur veut un envoi immédiat, depuis le site, sans rien qui tourne en permanence pour
ces deux boutons dont il se servira rarement.

## Décision

- Le site poste ces deux messages lui-même, au nom du bot, par l'API de Discord
  (`POST /channels/{id}/messages`), avec la clé du bot (`DISCORD_BOT_TOKEN`) ajoutée à ses
  variables. Le résultat (posté, salon introuvable, droit manquant) s'affiche aussitôt.
- Sans cette variable, rien ne change : le bot les poste à son prochain passage, comme avant.
- Le reste (agenda, bilan, avertissements, arrivées et départs) passe toujours par le bot.
- Le bouton « Candidater » posté par le site appartient au bot : c'est lui qui reçoit les clics.

## Écartés

- Demande gardée ouverte en permanence par le bot pour une réponse immédiate : jugée excessive
  pour deux boutons utilisés une ou deux fois.
- Commandes Discord : l'utilisateur veut tout faire depuis le site.

## Conséquences

- La clé du bot est aussi chez le site. Une faille du site permettrait d'agir sur le serveur
  Discord avec les droits du bot (le site détenait déjà la base et le credential de service).
  La clé n'est lue que côté serveur, jamais affichée ni écrite dans les journaux.
