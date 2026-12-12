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
- **Rythme** : le site vérifie chaque heure ; il sauvegarde si la dernière réussie date de plus de
  7 jours. Une sauvegarde manquée (site arrêté) part donc dès le redémarrage. Bouton « Sauvegarder
  maintenant » dans Réglages, réservé aux propriétaires, avec la date de la dernière et l'erreur
  éventuelle.
- **Restauration** : `pnpm db:restore <dossier du dépôt cloné> [fichier]` remplit une base **vide**
  (migrations déjà appliquées), en une seule transaction. `pnpm db:backup <dossier>` écrit la même
  sauvegarde sur le disque, sans GitHub (contrôle et essais en local).

## Conséquences

- Le dépôt de sauvegarde contient des données sensibles, dont les empreintes des mots de passe : il
  doit rester privé, et le jeton se garde comme un mot de passe (Coolify seulement, jamais dans le
  code). Un jeton qui fuit n'ouvre que ce dépôt.
- Le jeton expire (au plus un an chez GitHub) : la sauvegarde échoue alors et Réglages le montre.
- Une nouvelle table doit être ajoutée à la liste de sauvegarde : un test échoue sinon.
