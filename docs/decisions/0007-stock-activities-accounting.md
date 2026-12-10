# 0007 — Stock, activités, comptabilité, espace perso et agenda

Statut : acceptée par l'utilisateur (plan du 2026-12-08, « go faites les onglets »).

## Contexte

La gestion remplace l'Excel de la famille. Les entrepôts ont chacun un salon « registre » où un
webhook écrit chaque retrait et dépôt. Tout se déclare sur le site, jamais dans Discord.

## Décision

- **Stock** : objets (catégorie, règle, seuils, prix moyen) et entrepôts (salon Discord lié).
  Le stock n'est jamais saisi directement : il est la somme des mouvements (retraits, dépôts,
  corrections d'inventaire). Le bot transmet les lignes des registres (`POST /api/bot/movements`,
  idempotent par identifiant de message) ; un objet inconnu est créé dans « Divers ».
- **Activités** : une déclaration (vente PNJ, transac, labo, récolte, action, braquage) a des
  participants, des lignes d'objets (sortis des mains ou produits) et un gain. Le gain crée
  l'écriture de comptabilité correspondante.
- **Justifications** : par membre, objet et semaine, non expliqué = retiré − reposé − sorti déclaré.
  Les objets « consommables » ne sont pas suivis. Un chef valide ou demande une explication.
- **Comptabilité** : écritures d'entrée, de sortie et de blanchiment (argent sale donné, argent propre
  reçu : le taux se déduit). Montants en dollars entiers.
- **Semaine** : du lundi 00:00 au dimanche 24:00, heure de Paris. La clôture (avertissements de
  quota) se fait au premier passage sur la gestion après la fin de semaine, une seule fois.
- **Espace perso** : un compte est relié à un membre ; photo de profil stockée en base (table `Image`,
  servie par `/api/images/[id]`, PNG, JPEG ou WebP de 10 Mo au plus, type vérifié sur les octets).
- **Agenda** : événements perso ou famille, rappel en minutes, répétition hebdomadaire. L'envoi des
  rappels par le bot viendra avec la connexion Discord.
- **Réglages** : table clé-valeur (`Setting`) pour la tolérance et les identifiants Discord.

## Conséquences

Migration `management_tabs`. Nouveaux droits par grade. Le bot a besoin des intents
`GuildMessages` et `MessageContent` (privilégié, à activer sur le portail) pour lire les registres.
