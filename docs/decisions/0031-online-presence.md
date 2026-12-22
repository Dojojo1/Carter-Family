# 0031 — Qui est en ligne

Statut : acceptée par l'utilisateur (2026-12-22).

## Contexte

L'utilisateur veut voir, d'un clic, qui est sur la gestion en ce moment.

## Décision

- Chaque page de la gestion demande déjà `GET /api/live` toutes les 5 s (ADR 0025). Cette route
  note en mémoire le compte de la session (signature seule, sans lire la base) et l'heure.
- Est **en ligne** un compte vu dans les 20 dernières secondes. Un onglet caché ne demande plus
  rien : il sort de la liste.
- `GET /api/live/online` (session valide) rend les noms (nom RP, sinon nom de compte) et les
  photos ; les comptes coupés par Discord sont exclus.
- Un petit onglet (point vert) collé au bord droit de l'écran, calé sur l'horloge de la page, sur toutes
  les pages de la gestion : au clic, la liste (photo et nom) glisse hors du bord avec lui, comme un
  tiroir. Il la
  relit toutes les 15 s, onglet du navigateur visible seulement.

## Conséquences

Rien en base. La liste vit dans le processus du site : vide après un redéploiement, le temps que
les pages ouvertes redemandent (5 s). Avec plusieurs instances, il faudrait la mettre en base.
