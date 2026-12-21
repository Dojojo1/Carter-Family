# 0026 — Un propriétaire note des actions pour un membre

Statut : acceptée par l'utilisateur (2026-12-22).

## Contexte

Les leads notent souvent les actions des autres (transac, labo, braquage…). Aujourd'hui, celui qui
note est toujours compté dans l'action : impossible de la noter pour quelqu'un d'autre seul. Se
connecter avec le compte du membre n'est pas souhaitable (mot de passe, session à part).

## Décision

- **Mode « Je note pour… »**, réservé aux propriétaires : un menu en haut de Mes actions et de
  Braquages, et un bouton « Noter pour … » sur chaque membre (Membres, espace perso).
- Le choix **reste actif 12 h** (cookie `gestion-pour`, limité à `/gestion`), d'une action à l'autre
  et d'un onglet à l'autre ; un bandeau doré le rappelle, « Revenir à moi » l'arrête.
- Dans ce mode, le membre choisi prend la place de « toi » : il est compté d'office, les objets sans
  membre sont les siens, et la page montre sa semaine. Le propriétaire se coche lui-même s'il était
  là aussi.
- Pas de mention « notée par » : l'action s'affiche au nom du membre qui l'a faite (le choix de
  l'utilisateur, les leads notent pour leur groupe). Le compte qui l'a saisie reste enregistré en
  base, comme avant.
- Le serveur ignore le cookie pour tout compte qui n'est pas propriétaire, et vérifie que le membre
  existe et n'est pas parti.

## Conséquences

- « Mes actions » d'un membre : celles où il est compté (et celles notées sans participant par son
  compte), et non plus toutes celles que son compte a saisies.
- Rien ne change pour les comptes qui ne sont pas propriétaires.
