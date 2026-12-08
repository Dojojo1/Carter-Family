# 0006 — Grades tirés des rôles du serveur Discord

Statut : acceptée par l'utilisateur (2026-12-08).

## Contexte

Les grades RP existent déjà comme rôles sur le serveur Discord de la famille. Les retaper à la main
dans la gestion créerait deux listes à tenir à jour. La configuration doit rester simple.

## Décision

- Le bot lit tous les rôles du serveur (intent `Guilds` seulement, aucun intent privilégié) au
  démarrage et à chaque création, modification ou suppression de rôle, puis les envoie au site :
  `PUT /api/bot/roles`. Il ne touche jamais la base.
- La route vérifie le credential de service (`Authorization: Bearer`, comparaison en temps constant,
  distinct du token Discord) et valide le corps avec le contrat partagé (`@carter-family/contracts`).
- Le site garde une copie des rôles (table `DiscordRole`). Dans « Le conseil des Accès », on coche
  les rôles qui servent de grades : chaque rôle coché devient un grade lié (`Grade.discordRoleId`).
- Un grade lié suit Discord : même nom, ordre selon la position du rôle. Ses droits restent cochés
  sur le site. Si le rôle disparaît de Discord, le grade reste (droits conservés) mais n'est plus lié.
- Les grades créés à la main restent possibles en attendant le bot.
- `@everyone` et les rôles gérés par une intégration (bots) ne sont pas envoyés.

## Conséquences

Migration `discord_roles`. Le bot a besoin de `DISCORD_BOT_TOKEN`, `DISCORD_GUILD_ID` et
`API_SERVICE_CREDENTIAL` (même valeur que côté site) ; sans token, il reste hors ligne comme avant.
`pnpm gestion:roles-demo` remplit des rôles d'exemple en local pour tester sans Discord.
