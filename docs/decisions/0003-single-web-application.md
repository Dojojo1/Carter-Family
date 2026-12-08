# 0003 — Une seule application web et packages réduits

Statut : acceptée par l'utilisateur (2026-12-08).

## Contexte

website et management étaient deux applications Next.js identiques (mêmes dépendances, styles et
configuration), à déployer séparément pour un site de taille modeste. `packages/ui` et
`packages/utils` étaient vides ; `contracts` (types) et `validation` (schémas Zod) décrivaient deux
fois les mêmes réponses.

## Décision

- Fusionner management dans `apps/website` : vitrine sur `/`, espace de gestion sur `/gestion`,
  OAuth Discord sur `/api/auth/*`, port unique 3000.
- Supprimer `packages/ui` et `packages/utils` ; les composants vivent dans l'application.
- Fusionner `validation` dans `contracts` : schémas Zod, types déduits par `z.infer`.
- Conserver API et bot séparés : l'API reste seule propriétaire des permissions et de la base.

## Conséquences

3 applications et 5 packages applicatifs (+ 2 de configuration). Une seule image web, une seule
origine CORS. La protection de `/gestion` se fera dans l'application (session + permissions API).
Correction associée : Compose fournissait `API_INTERNAL_URL` alors que le code lit `API_BASE_URL`.
