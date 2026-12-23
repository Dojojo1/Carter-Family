# 0033 — Pages préparées au survol

Statut : acceptée (2026-12-23), à la demande de l'utilisateur (changement de page trop lent).

## Contexte

Les pages de la gestion sont dynamiques (session, droits) : un lien ne prépare d'avance que le
squelette de chargement. Chaque clic attend donc le serveur, et le squelette s'affiche.

## Décision

- Un composant monté une fois dans la gestion (`HoverPrefetch`) prépare la page complète d'un lien
  `/gestion` dès qu'on le survole 60 ms, qu'on le touche ou qu'on y arrive au clavier
  (`router.prefetch(href, { kind: 'full' })`). Le clic arrive en général 200 à 300 ms plus tard.
- Une page préparée sert 30 s (`experimental.staleTimes.static: 30` dans `next.config.ts`, au lieu
  de 5 min).
- Pour ne pas montrer de vieux chiffres : la version des données (ADR 0025) est notée à la
  préparation et relue à l'arrivée ; si elle a changé, la page est redemandée aussitôt.

## Conséquences

Un survol coûte un rendu serveur (au plus un par lien toutes les 30 s et par personne). Mesuré en
production locale : sans survol, squelette et 450 à 880 ms ; avec survol, pas de squelette et 60 à
130 ms. Les pages vitrine ne sont pas concernées (liens hors `/gestion`).
