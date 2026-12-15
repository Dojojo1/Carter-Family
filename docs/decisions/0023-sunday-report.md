# 0023 — Bilan du dimanche posté par le bot

Statut : acceptée par l'utilisateur (2026-12-15).

## Contexte

La famille veut un résumé de la semaine sur Discord sans ouvrir le site. Les chiffres existent déjà
dans la gestion (« La semaine », compta, alertes de stock). Le bot poste déjà les messages de
l'agenda en les demandant au site (ADR 0022).

## Décision

- **Une seule route pour tout ce que le bot poste** : `POST /api/bot/notices` (remplace
  `/api/bot/agenda`). Le site écrit chaque message, choisit sa destination (salon ou message privé)
  et le rôle éventuellement mentionné ; le bot ne fait que poster. Un nouveau message (avertissement,
  alerte…) n'aura qu'à s'ajouter côté site.
- **Quand** : chaque dimanche à l'heure choisie dans Réglages (21 h par défaut, heure de Paris), dans
  le **salon des annonces**, sans mention. Un bilan manqué (site ou bot arrêté) part dans les 12 h
  qui suivent, pas au-delà. Le lundi de la dernière semaine envoyée est gardé (`reportSentFor`) :
  un bilan par semaine, même si deux demandes se croisent.
- **Contenu** : gains déclarés, nombre d'actions et de braquages, bénéfice de la compta, podium des
  trois qui ont le plus rapporté, quotas (à jour / en retard, avec les noms), objets sous leur seuil
  d'alerte. Mêmes calculs que les pages de la gestion.
- **Texte modifiable** dans Réglages → « Messages Discord », comme l'agenda : mots remplacés
  (`{semaine}`, `{gains}`, `{actions}`, `{braquages}`, `{benefice}`, `{podium}`, `{quotas}`,
  `{stock}`), aperçu avec des chiffres d'exemple.

## Conséquences

- Sans salon des annonces réglé, aucun bilan ne part.
- Le bilan est pris le dimanche soir : ce qui est noté après l'envoi n'y figure pas (il reste visible
  dans « La semaine »).
- Le site et le bot doivent être redéployés ensemble (nouvelle route, nouveau contrat).
