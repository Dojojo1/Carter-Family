# 0012 — DA « Nuit × Console » : noir, chrome et or

Statut : acceptée par l'utilisateur (2026-12-10, choisie sur la maquette `nuit-console.html`).

## Contexte

Après plusieurs séries de maquettes, l'utilisateur a choisi un mélange de « Nuit » (photo qui respire,
verre fumé, bord lumineux) et de « La console » (coins de visée), en noir, chrome et or. Il veut garder la
disposition actuelle de la gestion : seul l'habillage change (voir la règle « DA = look »).

## Décision

- Remplace l'habillage de l'[ADR 0008](0008-management-noir-style.md) ; disposition, pages, onglets,
  fonctions et permissions inchangés.
- Fond : marbre noir veiné d'or avec le monogramme, qui respire lentement, avec du grain ; une lueur
  suit la souris. À la première entrée après chaque connexion (cookie posé à la connexion, effacé par l'écran en partant), un chargement « piratage » repris de l'intro de la
  vitrine sans ses photos (télé brouillée, titre décrypté, lignes de terminal, barre de progression). Logo doré de la famille en tête de la barre latérale.
- Matières : titres en métal poli (dégradé chrome dont le reflet suit la souris), or pour l'actif et
  l'important (onglet actif, mots en italique des titres), rouge seulement pour les alertes.
- Panneaux en verre fumé (barre latérale, chiffres, blocs repliables) : bord qui s'allume en or sous la
  souris et coins de visée qui s'étirent au survol.
- Formes de « Nuit » : panneaux de verre arrondis (14 px), barre latérale qui flotte, onglets en
  pastille, boutons ronds (blanc nacré pour le principal, verre pour le secondaire).
- Touches de « La console » : coins de visée sur chaque bloc, horloge de Paris dans le cadre en tête de page
  (police mono JetBrains Mono, embarquée via npm), cadran doré de la semaine sur l'accueil (actions
  notées au centre, l'arc avance jusqu'à dimanche minuit).
- Effets en CSS et deux petits composants client (`GestionAmbience`, `ConsoleClock`) et un cadran serveur (`WeekRing`) ; tout est coupé si l'utilisateur
  demande moins d'animations.

- Disposition par défaut : la barre latérale (choisie par l'utilisateur). La disposition « console »
  de la maquette `nuit-console.html` (barre du haut avec horloge et compte à rebours, dock d'icônes en
  bas) reste disponible avec le cookie `gestion-disposition=dock` (gardée en réserve).
- Un peu de couleur : photo de fond à moitié en couleur, lueurs or et rouge Carter.

## Conséquences

Jetons et effets dans `globals.css` (`.gestion-root`, classes `g-*`) ; boutons dans
`components/gestion/styles.ts`. Les maquettes restent locales (`.impeccable/`, ignoré par git).
