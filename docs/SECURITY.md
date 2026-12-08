# Sécurité et permissions

## Secrets

- Jamais de secret dans Git, logs, captures, documentation ou `public/`. Seuls les `.env.example` sont versionnés
  (`pnpm check:structure` refuse un vrai `.env`).
- `NEXT_PUBLIC_` = public. Les secrets restent côté serveur.
- Secrets distincts : token du bot, secret OAuth Discord, `NEXTAUTH_SECRET`, credential interservices
  (`API_SERVICE_CREDENTIAL`, ≥ 32 caractères), `DATABASE_URL`.
- Le logger masque ces clés ; les erreurs ne renvoient ni stack ni valeur reçue.

## Mesures en place

- OAuth Discord : scope `identify`, sessions JWT, cookies sécurisés en HTTPS ; désactivé (503) sans identifiants,
  configuration partielle refusée.
- API : CORS à liste exacte, limites de taille et de délai, erreurs normalisées, identifiant de requête généré.
- Comparaison du credential de service en temps constant ; refus si absent ou trop court.

## Permissions (à définir en phase 03)

Aucun rôle métier n'existe encore. Principes obligatoires :

- Refus par défaut, moindre privilège, vérification côté API de chaque opération et ressource.
- Masquer un bouton n'est pas une protection ; une origine CORS ou un token Discord n'est pas une autorisation.
- Identités séparées pour les humains (session Discord) et le bot (credential de service).
- Prévoir les tests de refus avec chaque permission.

## Webhooks

Aucun pour l'instant. Si besoin : signature vérifiée avant traitement, protection anti-rejeu, idempotence.
