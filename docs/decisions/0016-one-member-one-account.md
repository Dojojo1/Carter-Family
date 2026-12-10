# 0016 — Un membre, un compte ; le grade est porté par le membre

Statut : acceptée par l'utilisateur (2026-12-10). Complète [0005](0005-management-accounts.md) et
[0006](0006-grades-from-discord-roles.md).

## Contexte

Membres et comptes étaient séparés, chacun avec son propre grade, et c'était celui du compte qui
donnait les droits. Or chaque membre aura son compte, et plus tard le grade viendra des rôles Discord :
il faut une seule source.

## Décision

- Le grade est porté par le **membre** ; `Account.gradeId` disparaît. Un compte a les droits du grade
  de son membre ; sans membre, aucun droit (sauf le propriétaire, qui a tout). La migration
  `20261210210000_grade_on_member` recopie le grade du compte sur son membre s'il n'en avait pas.
- Un seul onglet **Membres** (l'onglet Comptes disparaît), visible avec `members.view` ou
  `accounts.manage` :
  - un membre peut être créé avec son identifiant de connexion : le compte naît en même temps, avec
    un mot de passe provisoire affiché une fois ;
  - un membre sans compte peut en recevoir un depuis sa ligne ;
  - supprimer un membre supprime son compte (jamais celui du propriétaire ni le sien) ;
  - les comptes sans personnage sont listés à part, pour être reliés ou supprimés.

## Suite prévue (pas encore faite)

Connexion par Discord : un joueur qui a le rôle d'accès de la famille obtient son compte et son membre
automatiquement, et son grade est le rôle Discord le plus haut relié à un grade, recalculé à chaque
connexion. Elle demandera une fiche à part (choix de la bibliothèque, secret OAuth dans Coolify).
