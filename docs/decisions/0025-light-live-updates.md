# 0025 — Mises à jour en direct, version légère

Statut : acceptée par l'utilisateur (2026-12-18).

## Contexte

Quand un membre agit (stock, agenda, compta…) ou que le bot enregistre un log de coffre, les autres
ne le voient qu'en rechargeant la page. L'utilisateur veut que ça apparaisse tout seul, sans rien
de lourd ni pour les membres ni pour le serveur (un seul site sur un VPS).

## Décision

- **Un numéro de version** gardé en mémoire par le site, augmenté à chaque changement : `changed()`
  (`server/live.ts`) remplace `revalidatePath` partout, et une ligne de registre enregistrée par le
  bot l'appelle aussi. Au démarrage, il part de l'heure : après un redéploiement, les pages se
  mettent à jour une fois.
- **Chaque page de la gestion demande ce numéro toutes les 5 s** (`GET /api/live`) et, s'il a
  changé, se met à jour en silence (`router.refresh()`) : les données changent, les formulaires
  en cours restent tels quels. Rien n'est demandé quand l'onglet est caché ; au retour, une
  vérification part tout de suite.
- `GET /api/live` ne répond qu'avec une session valide, vérifiée par sa signature seule, sans lire
  la base : la requête ne coûte presque rien.
- Écartés : un flux continu (SSE) ou des WebSockets, instantanés mais plus lourds (connexions
  ouvertes en permanence, reconnexions, serveur à part pour les WebSockets).

## Conséquences

- Jusqu'à 5 s de délai entre l'action d'un membre et son affichage chez les autres.
- Celui qui agit voit sa page se mettre à jour une seconde fois, quelques secondes après : sans
  effet visible, les données sont déjà à jour.
- Le numéro vit dans le processus : avec plusieurs instances du site, il faudrait le mettre en
  base. Une seule instance aujourd'hui.
