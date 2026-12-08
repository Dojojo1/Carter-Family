# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Les membres d'une famille (organisation criminelle) sur un serveur de jeu de rôle GTA RP, et leurs chefs.
Tous les membres utilisent la gestion : ils déclarent leurs activités, consultent leur espace perso, leur
stock en main, leurs avertissements et l'agenda. Les chefs, en plus, contrôlent le stock, valident les
justifications, tiennent la comptabilité, règlent les quotas et les droits.

Usage sur PC (déclarer, gérer, souvent en alt-tab ou sur un second écran pendant une session de jeu) et
sur téléphone (consulter). Les deux comptent.

## Product Purpose

Remplacer le classeur Excel de la famille : tout se déclare et se règle sur le site, le bot Discord compte
(registres des entrepôts) et prévient, sans jamais faire remplir quoi que ce soit dans Discord. Réussite :
chacun sait en quelques secondes ce qu'il a en main, ce qu'il doit justifier et où en est la semaine.

## Positioning

Un outil fait pour cette famille : le stock vient des registres Discord lus par le bot, les écarts
(retiré − reposé − vendu − utilisé…) se calculent seuls, la semaine se clôt le dimanche à minuit (Paris)
avec quotas par grade et avertissements automatiques.

## Operating Context

- Espace `/gestion` du site Carter Family (le site vitrine public est une autre surface).
- Onglets : Accueil, Stock, Activités, Justifications, Comptabilité, Classement, Moi (espace perso),
  Membres, Agenda, Conseil (grades et droits), Réglages. Chaque onglet dépend des droits du grade.
- Grades synchronisés depuis les rôles Discord ; connexion par identifiant et mot de passe pour l'instant.
- Semaine du lundi 00:00 au dimanche 24:00, heure de Paris.

## Capabilities and Constraints

- Toutes les fonctions et permissions existantes sont conservées par toute refonte visuelle.
- Données sensibles du jeu (argent sale, armes) : accès réservé aux comptes connectés, selon droits.
- Images (avatars) stockées en base, PNG/JPEG/WebP ≤ 2 Mo.
- Interface en français ; code en anglais.
- Pas encore faits : messages envoyés par le bot, photos du vitrine éditables, connexion Discord.

## Brand Commitments

Nom : Carter Family. L'utilisateur a demandé de repartir de zéro pour l'apparence de la gestion
(logo, filet, nature morte et bandeaux remplaçables) : l'ancien look de la gestion n'est pas une contrainte.

## Evidence on Hand

Données de démonstration fictives (`pnpm gestion:demo`). Aucun vrai nom ni numéro de membre ne doit
apparaître dans le code, la doc ou les captures.

## Product Principles

1. Lisible d'un coup d'œil : l'état de la semaine et ce qui demande une action d'abord.
2. Déclarer vite : un formulaire ne perd jamais ce qui a été saisi.
3. Chacun voit ce qui le concerne ; les chefs voient le reste selon leurs droits.
4. Même qualité sur PC et sur téléphone.
