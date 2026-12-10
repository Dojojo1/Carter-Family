# Sécurité et permissions

## Secrets

- Jamais de secret dans Git, logs, captures, documentation ou `public/`. Seuls les `.env.example` sont versionnés
  (`pnpm check:structure` refuse un vrai `.env`).
- `NEXT_PUBLIC_` = public. Les secrets restent côté serveur.
- Secrets distincts : token du bot, secret OAuth Discord, `NEXTAUTH_SECRET`, credential interservices
  (`API_SERVICE_CREDENTIAL`, ≥ 32 caractères), `DATABASE_URL`.
- Le logger du bot masque ces clés ; les erreurs ne renvoient ni stack ni valeur reçue.

## Mesures en place

- Gestion : comptes créés par un gestionnaire, mots de passe scrypt, session en cookie `httpOnly` signé
  (`SESSION_SECRET`), droits relus en base à chaque requête, essais de connexion limités.
- En local seulement, `GESTION_SANS_CONNEXION=1` ouvre la gestion sans connexion avec le premier compte
  propriétaire ; ignoré dès que `NODE_ENV` vaut `production` (`next build`/`next start`, Coolify).
- OAuth Discord : scope `identify`, sessions JWT, cookies sécurisés en HTTPS ; désactivé (503) sans identifiants,
  configuration partielle refusée.
- API (routes `/api` du site) : même origine que le site, erreurs sans détail ni valeur reçue.
- Comparaison du credential de service en temps constant ; refus si absent ou trop court.

## Permissions (à définir en phase 03)

Aucun rôle métier n'existe encore. Principes obligatoires :

- Refus par défaut, moindre privilège, vérification côté API de chaque opération et ressource.
- Masquer un bouton n'est pas une protection ; une origine CORS ou un token Discord n'est pas une autorisation.
- Identités séparées pour les humains (session Discord) et le bot (credential de service).
- Prévoir les tests de refus avec chaque permission.

## Webhooks

Aucun pour l'instant. Si besoin : signature vérifiée avant traitement, protection anti-rejeu, idempotence.

- Routes du bot (`/api/bot/*`) : credential de service obligatoire, corps de 64 Kio au plus, contrat validé.
- Photos de profil : 10 Mo au plus, format reconnu à ses octets (PNG, JPEG, WebP), servies avec `nosniff`
  et seulement aux comptes connectés.
