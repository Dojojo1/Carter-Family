# 0001 — Vérification des déclarations tierces TypeScript

Statut : acceptée (phase 02, 2026-12-08).

## Contexte

`skipLibCheck: false` était global. Le build de `packages/auth` échouait sur des déclarations
tierces chargées via `next-auth` → `next` → `react-dom`, et non sur le code du projet :

- `next@16.5.0` publie `dist/compiled/@vercel/og/types.d.ts` qui importe un fichier
  `satori` non livré, et `image-optimizer/sharp.d.ts` qui référence un membre `sharp` absent ;
- `next-auth@4.24.15` importe les types de `nodemailer`, `@auth/core` et `cookie`,
  dépendances optionnelles non déclarées ;
- sans lib DOM/ES2024, les types Next ne résolvent pas `Headers`, `PromiseWithResolvers`, etc. ;
- avec DOM, `lib.dom` de TypeScript 5.9 et `@types/node@26` divergent (URLPattern, typed arrays).

Essai TypeScript 6.0.3 + ES2024 : les conflits DOM/Node disparaissent, mais pas les
déclarations Next/next-auth incomplètes. Aucune version ni installation projet ne les corrige
sans ajouter des dépendances inutilisées (nodemailer, @auth/core), et `satori` reste introuvable.

## Décision

- `skipLibCheck: true` uniquement dans `config-typescript/nextjs.json` et dans la configuration
  de `packages/auth`, seuls graphes qui chargent les déclarations Next.
- `skipLibCheck: false` conservé dans `base.json` et `node.json` : API, bot et paquets Node
  continuent de vérifier toutes leurs déclarations.
- `packages/auth` compile en `module: ESNext` / `moduleResolution: Bundler` avec lib DOM :
  son entrée `server` n'est consommée que par Next (bundler), ce qui aligne l'interopérabilité
  CommonJS de next-auth entre typage et exécution. L'entrée `service` n'importe que `node:crypto`.
- Lib `ES2024` pour les applications Next (types `PromiseWithResolvers` attendus par Next 16).
- TypeScript reste en 5.9.3 et `@types/node` en 26.6.11 (tag officiel `ts5.9`) : pas de montée
  de version requise. Node 26.13.1 LTS reste la cible (`engines`).

## Conséquences

Le code du projet reste vérifié en mode strict partout. Les erreurs internes aux `.d.ts` de
Next/next-auth ne sont plus signalées dans ces deux graphes. À réévaluer lors de la migration
vers Auth.js v5 ou d'une version de Next livrant des déclarations complètes.

## Complément — types Node du bot

`@types/node@26` renomme `util.InspectOptionsStylized` en `InspectContext`, alors que
`@sapphire/shapeshift@4.0.0`, imposé par `discord.js@14.28.1` (dernière version stable),
importe encore l'ancien nom. Plutôt que d'ignorer les déclarations du bot, `apps/discord-bot`
épingle `@types/node@25.9.12` (dernière série compatible) ; le reste du dépôt garde 26.6.11.
Le bot n'utilise aucune API propre à Node 26. À retirer dès qu'une version de discord.js
embarque une shapeshift compatible.
