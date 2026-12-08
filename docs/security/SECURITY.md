# Sécurité

## Secrets et exposition

Chaque application possède son .env.example documenté, sans valeur confidentielle.
Ne créer aucun .env réel pour cette étape. Les secrets ne vont ni dans Git, logs,
captures, documentation ou assets publics. NEXT_PUBLIC_ est une exposition publique.
Les valeurs vides sont des emplacements, pas des credentials de test à réutiliser.

Séparer token Discord, identifiants Discord, secret de session, credentials interservices,
URL internes/publiques et credentials PostgreSQL. Rotation et révocation à définir lors du choix auth.

## Frontières

API : authentification, autorisation explicite, validation et accès aux données.
Web/bot : pas de Prisma ou PostgreSQL direct. Marquer les futures entrées serveur par des barrières
adaptées au framework ; vérifier les graphes transitifs client, pas seulement les imports directs.
auth devra avoir des points d'entrée client/serveur distincts ; rien n'est encore exposé.

## Avant activation

Choisir fournisseur d'authentification, mécanisme interservices et stockage de secrets.
Définir cookies Secure/HttpOnly/SameSite et protection CSRF si sessions par cookies.
Configurer CORS explicite, quotas, délais, limites de payload et messages d'erreur sans stack publique.
Journalisation minimale, masquage des tokens et durée de rétention à décider.
Installation approuvée puis audit du lockfile et des scripts de dépendances.
Ne pas inventer de cryptographie ni ajouter un système d'authentification spéculatif.
