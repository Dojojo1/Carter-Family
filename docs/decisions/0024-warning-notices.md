# 0024 — Avertissement signalé au membre sur Discord

Statut : acceptée par l'utilisateur (2026-12-15).

## Contexte

Un membre qui reçoit un avertissement dans la gestion ne le voit que s'il ouvre le site. Chaque
membre a un salon perso sur le serveur, rangé dans une même catégorie. Le bot poste déjà ce que le
site lui demande (ADR 0022, 0023).

## Décision

- Chaque avertissement nouveau est ajouté aux messages de `POST /api/bot/notices`, avec la
  destination `personal` : le **salon perso** du membre, sinon un **message privé**.
- Le bot cherche ce salon dans la catégorie réglée (« Catégorie des salons perso ») : le salon
  dont les permissions nomment le membre. Pas de catégorie ou pas de salon trouvé : message privé.
- Le membre est mentionné ; le message dit la raison, qui l'a donné, la date et le nombre total.
- Colonne `Warning.notifiedAt` : marquée en prenant le message, comme l'agenda, pour qu'il ne parte
  qu'une fois. Les avertissements existants sont marqués à la migration ; ceux de plus de 7 jours ou
  d'un membre sans compte Discord lié ne partent jamais.
- Texte modifiable dans Réglages → « Messages Discord » (`{membre}`, `{raison}`, `{par}`, `{date}`,
  `{total}`).

## Conséquences

- Le compte Discord du membre doit être lié dans sa fiche.
- Le site et le bot doivent être redéployés ensemble (nouvelle destination dans le contrat).
