# Stratégie de vérification

## État présent

Aucun code métier, aucune route et aucun test artificiel. Aucune dépendance installée.
Le contrôle `node scripts/maintenance/check-structure.mjs` fonctionne avec Node seul.
Il vérifie les dossiers attendus, la syntaxe des JSON, les chemins Markdown relatifs et l'absence
de lockfile/node_modules dans cette étape. Il ne valide ni le typage ni les configurations au runtime.

## Activation future

- Vitest : tests unitaires proches du code, intégration dans tests/integration.
- Tests React : décider et approuver l'environnement DOM et la bibliothèque d'interaction avant installation.
- Playwright : parcours .spec.ts dans tests/e2e, aucun navigateur installé à cette étape.
- Le serveur cible devra être démarré explicitement ; management pourra avoir une configuration/projet distinct.
- Aucun accès à une vraie base, Discord ou service tiers dans les tests sans autorisation et environnement dédié.
- TypeScript : ajouter les scripts typecheck et des configurations tests adaptées dès que des sources existent.
- ESLint : ajouter les scripts lint aux workspaces contenant du code ; aucun succès vide à considérer comme preuve.

Les configurations Vitest et Playwright sont préparées ; zéro test ne constitue pas un résultat valide.
Le build Next est volontairement impossible avant création autorisée des routes/layouts.
La génération et validation Prisma attendent l'activation du package database et sa configuration Prisma 7.
