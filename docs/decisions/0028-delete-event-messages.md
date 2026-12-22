# 0028 — Effacer les messages Discord d'un événement supprimé

Statut : acceptée par l'utilisateur (2026-12-22).

## Contexte

Supprimer un événement de l'agenda laissait son annonce et ses rappels sur Discord. Le site ne
savait pas quels messages le bot avait postés : il les lui remettait sans rien retenir.

## Décision

- Un message d'agenda porte un **repère** (`ref`, « event:<id> ») dans `POST /api/bot/notices`.
- Une fois postés, le bot rend ces messages au site par **`POST /api/bot/notices/posted`** (salon et
  identifiant du message). Le site les garde dans la table **`EventMessage`**, liée à l'événement.
- Supprimer l'événement **vide le lien** (`onDelete: SetNull`) : le message devient à effacer. Un
  message rendu pour un événement déjà supprimé est gardé de la même façon.
- `POST /api/bot/notices` renvoie aussi **`deletions`** (100 au plus) : le site les retire de la
  table en les remettant, le bot les efface. Un message ou un salon déjà disparu est ignoré.

## Conséquences

Une table de plus, ajoutée à la sauvegarde. Les messages postés avant ce changement ne sont pas
connus : ils restent sur Discord. Effacer ses propres messages ne demande aucune permission de plus
au bot. Le site et le bot doivent être déployés ensemble (le bot accepte un site qui ne renvoie pas
encore `deletions`).
