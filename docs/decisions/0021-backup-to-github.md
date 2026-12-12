# 0021 — Sauvegarde automatique vers un dépôt GitHub privé

Statut : acceptée par l'utilisateur (2026-12-12).

## Contexte

Le serveur et le Coolify ne sont pas à la famille : on ne sait pas si la base est sauvegardée, et on
ne peut rien y régler. Une panne effacerait tout l'historique (stock, compta, braquages, agenda).
Le dépôt du code est public et redéploie le site à chaque push : il ne peut pas recevoir les données.

## Décision

- **Un dépôt GitHub privé à part**, réservé aux sauvegardes, appartenant à l'utilisateur. Le site y
  écrit avec un jeton « fine-grained » limité à ce seul dépôt (permission Contents en écriture).
- **Variables** : `BACKUP_GITHUB_REPO` (`propriétaire/nom`) et `BACKUP_GITHUB_TOKEN`. Une manquante
  ou invalide : sauvegarde désactivée, signalée dans Réglages.
- **Contenu** : toutes les tables dans `sauvegardes/<date>.json.gz` (une par sauvegarde), plus la
  dernière migration appliquée ; les images à part dans `images/<id>`, envoyées une seule fois (une
  image ne change jamais). Chaque sauvegarde est un seul commit.
- **Rythme** : **chaque jour vers 7 h** (heure de Paris), choisi par l'utilisateur le 2026-12-12 au
  lieu d'une fois par semaine (au pire une journée perdue). Le site vérifie chaque heure et
  sauvegarde si aucune n'a réussi depuis le dernier passage de 7 h : elle part entre 7 h et 8 h, et
  une sauvegarde manquée (site arrêté) part dès le redémarrage. Bouton « Sauvegarder
  maintenant » dans Réglages, réservé aux propriétaires, avec la date de la dernière et l'erreur
  éventuelle.
- **Restauration** : `pnpm db:restore <dossier du dépôt cloné> [fichier]` remplit une base **neuve**
  (migrations appliquées, ni compte ni membre), en une seule transaction. `pnpm db:backup <dossier>` écrit la même
  sauvegarde sur le disque, sans GitHub (contrôle et essais en local).

## Conséquences

- Environ 365 fichiers par an (31 Ko chacun au départ) : rien à faire avant des années ; on
  pourra ne garder que les 30 derniers jours et un par mois si le dépôt devient gros.
- Le dépôt de sauvegarde contient des données sensibles, dont les empreintes des mots de passe : il
  doit rester privé, et le jeton se garde comme un mot de passe (Coolify seulement, jamais dans le
  code). Un jeton qui fuit n'ouvre que ce dépôt.
- Le jeton expire (au plus un an chez GitHub) : la sauvegarde échoue alors et Réglages le montre.
- Une nouvelle table doit être ajoutée à la liste de sauvegarde : un test échoue sinon.
