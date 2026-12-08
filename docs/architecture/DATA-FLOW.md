# Flux de données

```mermaid
flowchart LR
  W[Site public] --> C[api-client / contrats / validation]
  M[Gestion privée] --> C
  B[Bot Discord] --> C
  C --> A[API /api/v1]
  A --> P[Permissions et services métier]
  P --> D[database / Prisma]
  D --> DB[(PostgreSQL)]
  A -. Réponses autorisées .-> C
  C -. Données filtrées .-> W
  C -. Données filtrées .-> M
  C -. Données filtrées .-> B
```

Schéma cible uniquement : aucun transport, serveur, contrat ou connexion n'est implémenté.
Discord communiquera avec le bot ; les événements du bot seront transmis à l'API selon ses permissions.
Aucun flux direct bot/base ou navigateur/base n'est permis.

## Frontières à appliquer lors de l'implémentation

1. Client : entrée structurée et validation de confort, sans remplacer la validation serveur.
2. api-client : délai maximal, annulation et normalisation des erreurs.
3. API : authentification, autorisation par opération et ressource, validation Zod et quotas.
4. Services : logique métier et idempotence ; écritures atomiques à concevoir avec les contraintes de données.
5. Réponse : contrat partagé, filtrage des informations et identifiant de corrélation.
6. Logs : statut, durée et corrélation, jamais tokens ni contenu sensible.

Reprises bornées avec backoff/jitter uniquement pour erreurs transitoires et opérations sûres.
Ne pas réessayer automatiquement une écriture sans clé d'idempotence.
Les événements Discord devront conserver un identifiant stable pour la déduplication,
avec durée de rétention et stockage à décider. Aucun mécanisme distribué supplémentaire maintenant.
L'indisponibilité de l'API ne doit pas nécessiter de redémarrer les applications web ou le bot.
