# 0019 — Le bot tient les grades et l'accès à jour

Statut : acceptée par l'utilisateur (2026-12-11). Complète [0018](0018-discord-login.md).

## Contexte

La connexion Discord vérifie le rôle d'accès seulement au moment de se connecter : un joueur qui
perd le rôle ou quitte le serveur gardait la gestion jusqu'à la fin de sa session (12 h).

## Décision

- Le bot demande l'intent privilégié **Server Members** (« Server Members Intent », à cocher dans le
  Developer Portal) et envoie au site la liste de **tous** les membres humains du serveur avec leurs
  rôles (`PUT /api/bot/members`) : au démarrage (changements manqués pendant l'arrêt), puis à chaque
  arrivée, départ ou changement de rôles, regroupés sur 2 s, réessayés si le site ne répond pas.
- Pour chaque membre du site relié à Discord (`Member.discordUserId`) :
  - **grade** = rôle le plus haut relié à un grade (même règle qu'à la connexion) ;
  - **sans le rôle d'accès ou absent du serveur** : `Account.accessRevokedAt` est posé ; la session
    en cours ne vaut plus rien (le compte est relu à chaque requête) et la connexion, Discord ou mot
    de passe, est refusée. Jamais pour un propriétaire ;
  - **rôle retrouvé** (liste du bot ou connexion Discord) : l'accès est rendu.
- Un compte sans ID Discord n'est pas concerné.

## Conséquences

- Sans l'intent coché sur le portail, Discord refuse la connexion du bot : il faut l'activer avant de
  déployer cette version.
- Pour un serveur de taille normale, la liste fait quelques kilo-octets ; la route accepte 2 Mio.
