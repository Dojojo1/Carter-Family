# 0017 — Connexion avec le nom RP, plusieurs propriétaires

Statut : acceptée par l'utilisateur (2026-12-11). Complète [0016](0016-one-member-one-account.md).

## Contexte

Un compte avait son propre identifiant, à choisir et à relier à un membre. L'utilisateur veut plus
simple : le compte, c'est le personnage. Il n'y a plus de compte « admin » à part : les propriétaires
sont des personnages de la famille, et il peut y en avoir plusieurs.

## Décision

- **Nom de connexion = nom RP.** Le membre tape son nom RP ; majuscules, accents et espaces en trop
  ne comptent pas (`loginName`, « Léon Carter » = « leon carter »). Deux membres ne peuvent pas avoir
  des noms qui s'écrivent pareil.
- **Compte créé avec le membre**, avec un mot de passe provisoire affiché une fois à celui qui l'ajoute.
  Changer le nom RP change le nom de connexion ; le mot de passe reste.
- Un membre ajouté avant ce changement reçoit son compte d'un clic (« Créer son compte »).
- Au démarrage, chaque compte relié prend le nom RP de son personnage ; si ce nom est déjà pris par un
  autre compte, il garde l'ancien (un avertissement le signale dans les journaux).
- **Plusieurs propriétaires.** Un propriétaire peut rendre un autre membre propriétaire ou le lui
  retirer, jamais à lui-même ; un propriétaire ne peut être supprimé que par un propriétaire, et il en
  reste toujours au moins un.
- **Anciens comptes** (sans personnage) : listés à part, à rattacher une fois à leur membre (ils
  prennent son nom RP et gardent leur mot de passe) ou à supprimer. C'est l'outil de passage pour le
  compte « admin » créé par `GESTION_OWNER`.

## Conséquences

- Les noms RP se devinent : la protection repose sur le mot de passe (scrypt, changé à la première
  connexion) et la limite d'essais de connexion, comme avant.
- `GESTION_OWNER` sert toujours au tout premier démarrage (aucun propriétaire) ; ensuite elle est sans
  effet et peut être retirée de Coolify.
