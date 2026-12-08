# Versions préparées et compatibilité

Vérification : 2026-12-05, lecture HTTPS du registre npm, sans téléchargement ni installation de paquets.
Les versions ci-dessous sont inscrites dans les manifestes, **installation en attente de validation**.
Aucun lockfile : les dépendances transitives ne sont pas encore verrouillées ou testées.

| Outil                        | Version préparée | Vérification déclarative                                                    |
| ---------------------------- | ---------------- | --------------------------------------------------------------------------- |
| Node.js                      | >=26.13.1 <27    | Version locale 26.13.1 ; ligne 26 LTS d'après le calendrier officiel        |
| pnpm                         | 12.26.0          | engines Node >=18 ; installé globalement, scripts approuvés via allowBuilds |
| Next.js / eslint-config-next | 16.5.0           | Node >=20.9 ; React ^19 ; ESLint >=9 ; TS <6.1                              |
| React / React DOM            | 19.3.1           | Versions alignées ; peer React DOM ^19.3.1                                  |
| TypeScript                   | 5.9.3            | Évite latest 7.0.2, hors plage de typescript-eslint et eslint-config-next   |
| Turbo                        | 2.11.13          | Version stable publiée ; exécution non vérifiée                             |
| ESLint                       | 10.16.0          | Node >=24 accepté ; pris en charge par typescript-eslint                    |
| typescript-eslint            | 8.74.0           | ESLint ^10 et TypeScript >=4.8.4 <6.1                                       |
| Prettier                     | 3.10.2           | Node >=14                                                                   |
| Vitest / Vite                | 5.1.2 / 8.0.0    | Node 26 accepté ; Vite ^8 dans les peers Vitest                             |
| Playwright Test              | 1.65.2           | Node >=20 ; Chromium installé, E2E réussis le 2026-12-08                    |
| Discord.js                   | 14.28.1          | Node >=18 selon métadonnées publiées ; connexion non testée                 |
| Prisma / client              | 7.10.1           | Même version ; Node >=24 et TS >=5.4 acceptés                               |
| Zod                          | 4.6.7            | Version stable publiée ; aucun schéma métier                                |
| @types/node                  | 26.6.11          | Ligne majeure alignée sur Node 26                                           |
| @types/react / react-dom     | 19.3.3 / 19.3.0  | Ligne React 19 ; peer DOM ^19.3.0                                           |

Le tag Prisma latest renvoyait 8.0.0-rc.40 : préversion volontairement écartée.
Les tags ne sont pas une garantie de stabilité ; relire les numéros exacts et leurs métadonnées avant installation.
La vérification engines/peers ne garantit pas la compatibilité effective : celle-ci reste à tester après validation.
Le moteur local ne sera pas installé ou modifié par cette étape.

## Base de données

PostgreSQL prévu, version exacte non arrêtée. Aucune base ni image choisie.
Prisma 7 nécessitera une configuration prisma.config.ts, une stratégie de chargement des variables,
un adaptateur PostgreSQL et son driver compatibles à valider avant activation.
Le schéma ne contient que le générateur et le fournisseur PostgreSQL ; aucun modèle.
Ne pas lancer generate, migrate ou db push à cette étape.

## Sources

- Métadonnées exactes : https://registry.npmjs.org/next/16.5.0
- React DOM : https://registry.npmjs.org/react-dom/19.3.1
- ESLint Next : https://registry.npmjs.org/eslint-config-next/16.5.0
- TypeScript ESLint : https://registry.npmjs.org/typescript-eslint/8.74.0
- Prisma stable : https://registry.npmjs.org/prisma/7.10.1 et https://registry.npmjs.org/@prisma/client/7.10.1
- Vitest : https://registry.npmjs.org/vitest/5.1.2
- Calendrier Node : https://github.com/nodejs/Release
- Exigences Prisma 7 : https://www.prisma.io/docs/orm/v7/reference/system-requirements

Ces sources doivent être reconsultées à l'installation ; pas de promesse de compatibilité future.

## Ajustements phase 02 (2026-12-08)

- `@types/node` 26.6.11 (tag `ts5.9`) partout, sauf `apps/discord-bot` épinglé en 25.9.12 :
  `@sapphire/shapeshift@4` (via discord.js 14.28.1) importe `util.InspectOptionsStylized`, renommé en Node 26.
- TypeScript 5.9.3 conservé ; 6.0.3 testé sans bénéfice sur les déclarations Next/next-auth.
- `skipLibCheck: true` limité aux graphes Next (voir [ADR 0001](../decisions/0001-typescript-library-checks.md)).
- Prisma 7.10.1 : `prisma validate` réussi sous Node 26.13.1, sans avertissement de version.
