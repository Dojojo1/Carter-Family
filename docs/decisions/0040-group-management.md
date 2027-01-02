# 0040 — Absences, présence, fiches des groupes, historique et notes privées

Statut : acceptée par l'utilisateur (2027-01-02).

## Contexte

Un membre en vacances prenait un avertissement de quota ; personne ne savait qui venait à un
événement ; un groupe n'avait qu'un nom ; rien ne gardait les changements de grade ; les chefs
n'avaient nulle part où écrire entre eux. L'utilisateur veut tout cela **sur le site seulement**,
sans rien ajouter dans Discord. L'alerte de stock bas existait déjà (Stock → alertes).

## Décision

- **Absences** (`Absence`, jours entiers) : chacun déclare la sienne dans Mon espace, à partir
  d'aujourd'hui ; le droit « Modifier les membres » permet de noter celle d'un autre, même passée. Au
  moins trois jours d'absence dans la semaine (choix de l'utilisateur) : pas d'avertissement
  automatique, ni « en retard ». En dessous, le quota reste exigé.
  « De retour » arrête l'absence la veille ; un membre ne peut pas effacer une absence commencée.
- **Présence** (`EventReply`) : Présent, Peut-être ou Absent à la prochaine séance d'un événement
  famille ; un événement hebdomadaire repart sans réponse chaque semaine.
- **Fiche d'un groupe** (`Crew`) : allié, neutre ou ennemi, contact, téléphone, notes ; un groupe peut
  s'ajouter à la main. Une fusion complète la fiche gardée.
- **Historique** (`MemberChange`) : grade et statut, écrits à chaque changement (fiche, connexion
  Discord, bot) avec les noms du moment ; affichés avec l'arrivée, les avertissements et les absences.
- **Notes privées** (`PrivateNote`) sur un membre ou un groupe : droit `notes.private`, à cocher par
  grade dans le Conseil, donné à aucun grade au départ. Elles ne sont lues en base que pour qui a ce
  droit, et jamais affichées sur son propre espace.

## Conséquences

Quatre tables de plus, ajoutées à la sauvegarde. L'historique des grades commence à la mise en ligne.
Supprimer un grade retire ce grade à ses membres sans ligne d'historique.
