# Conventions

Anglais pour les identifiants et noms techniques ; français pour les explications.
Dossiers et assets : kebab-case. Composants, types et interfaces : PascalCase.
Variables/fonctions : camelCase ; constantes globales : UPPER_SNAKE_CASE ; hooks : useX.
Tests : .test.ts, .test.tsx ou .spec.ts. Les noms natifs page.tsx, layout.tsx et next.config.ts prévalent.

TypeScript strict ; imports de types explicites ; ne pas neutraliser les erreurs par any ou ts-ignore sans justification.
Next utilise la résolution Bundler et Node utilise NodeNext. Les imports relatifs Node destinés au JS compilé
emploieront l'extension .js. Les alias @/ sont limités à chaque application Next, jamais inter-applications.
Le rootDir/outDir est défini dans le tsconfig consommateur : les chemins relatifs d'un extends sont résolus depuis sa source.

app contient routes et conventions Next, pas les services métier ni les composants complexes.
Les Server Components sont la valeur par défaut ; use client est local et motivé.
Features par domaine ; ne créer que les sous-dossiers utilisés. Monter un élément dans le commun de l'application
ou un package uniquement quand plusieurs consommateurs réels le justifient.

Prettier : 2 espaces, guillemets simples, points-virgules, largeur 100, LF UTF-8.
ESLint flat config commun ; extensions Next locales. Les configurations deviennent exécutables après installation validée.
