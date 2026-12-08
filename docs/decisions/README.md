# Décisions d'architecture

Écrire une décision courte avant un choix structurant : contexte, options,
décision, statut, conséquences et validation utilisateur si requise.
Nommage futur : NNNN-kebab-case.md. Pas d'ADR factice pour un choix non réalisé.

## Décisions

- [0001 — Vérification des déclarations tierces TypeScript](0001-typescript-library-checks.md)
- [0002 — Version de la bibliothèque d'authentification](0002-auth-library-version.md)
- [0003 — Une seule application web et packages réduits](0003-single-web-application.md)

## Acquis du cahier des charges

Monorepo pnpm/Turbo ; React/Next App Router/TypeScript/Node ;
applications indépendantes ; API centrale ; PostgreSQL/Prisma prévus ;
Discord.js prévu ; Zod ; ESLint/Prettier ; Vitest/Playwright ; Docker/Coolify futurs.

## À valider

- Domaines métier, contrats, permissions et modèle de données.
- Version PostgreSQL, adaptateur Prisma/pg et configuration Prisma 7.
- Packaging et compilation des bibliothèques au premier usage.
- Direction artistique, infrastructure et stratégie opérationnelle.
