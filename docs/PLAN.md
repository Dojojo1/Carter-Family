# Plan produit de la gestion

Validé avec l'utilisateur le 2026-12-08. Ordre de construction ; chaque étape a sa fiche de décision
au moment où elle commence. Principe : tout se déclare et se règle sur le site, le bot compte et
prévient, sans jamais demander de remplir quoi que ce soit dans Discord.

Choix validés : images stockées en base ; contenu du site vitrine lu en base (photos actuelles par
défaut) ; réglages du bot lus depuis le site.

0. **Grades depuis Discord** — fait ([ADR 0006](decisions/0006-grades-from-discord-roles.md)).
1. **Catalogue et entrepôts** (fait) — catégories (Drogues, Matières premières, Armes blanches, Armes à feu,
   Munitions, Matériel de braquage, Divers) ; par objet : règle (à justifier, consommable, à rendre),
   seuils (urgent, OK, trop) et prix moyen. Objet inconnu dans un registre : créé dans Divers.
2. **Mouvements et stock** (fait) — lus par le bot dans le salon registre de chaque entrepôt ; tableau de bord
   du stock (par entrepôt, total, en circulation, derniers mouvements, écarts ouverts, semaine).
3. **Justifications** (fait) — solde par membre et par objet (retiré − reposé − vendu − transac − utilisé −
   donné − perdu). Opérations groupées (transac, labo, braquage) déclarées une fois sur le site, avec
   les retraits proposés dans la fenêtre −1 h 30 / +30 min. Les chefs valident, demandent une
   explication ou laissent ouvert. Tolérance réglable.
4. **Activités** (fait) — ventes PNJ, transactions, labo, récolte, actions, braquages avec participants.
5. **Comptabilité** (fait) — entrées, sorties, bénéfice de la semaine, argent propre et sale, blanchiments
   (taux libre), historique, dépenses déclarées.
6. **Classement et quotas** (fait) — quotas par grade, remise à zéro le dimanche à minuit (Paris),
   avertissement automatique si un quota n'est pas atteint.
7. **Espace perso** (fait) — profil et photo, avertissements (compteur, retrait manuel), sa semaine, son
   stock en main, rappels. Privé sauf droit « Voir les espaces perso ».
8. **Agenda** (fait) — rendez-vous perso ou famille, rappel réglable (1 h par défaut), répétition.
9. **Réglages et site vitrine** (réglages faits ; photos du vitrine à faire) — photos du site, salons et webhooks des entrepôts, rôles, salons
   d'alerte, rappels, tolérance, clôture de semaine.
10. **Connexion Discord** — création automatique du membre (surnom du serveur, avatar), salon perso.
11. **Bot** — lecture silencieuse des registres, récap perso quotidien au plus, alertes d'écart aux
    chefs, bilan du dimanche.

Plus tard : paye, absences, événements.
