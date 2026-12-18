# 0020 — Une banque de photos pour la vitrine et la gestion

Statut : acceptée par l'utilisateur (2026-12-12). Remplace le fond de marbre de [0012](0012-chrome-gold-night.md).

## Contexte

Les photos de la vitrine (16 captures) et le fond de la gestion étaient des fichiers fixés dans le
code : pour en changer, il fallait un développeur et un déploiement. La famille veut ajouter ses
propres photos et que la vitrine et la gestion piochent dans la même réserve.

## Décision

- **Banque de photos en base** (`SitePhoto`) : chaque photo envoyée depuis la gestion est
  recompressée sur le serveur avec `sharp` (WebP, 3840 px au plus, métadonnées retirées) et gardée
  en deux tailles dans `Image` : pleine et vignette (4:5). Chaque photo a un **filtre** facultatif
  (`GalleryCategory`), réglable : ajouter, renommer, ordonner, retirer.
- **Portraits** (`Portrait`) : nom, rôle et photo, saisis librement, ordonnés ; ce sont les fiches
  « La famille » de la vitrine.
- **Droit dédié** `photos.manage` (« Gérer les photos du site »), coché par grade ; les propriétaires
  l'ont toujours. Une page « Photos » dans la gestion.
- **Vitrine** : rendue à chaque visite ; chaque emplacement photo (entrée, accueil, histoire,
  valeurs, héritage, activités) prend une photo **au hasard** dans la banque ; la galerie montre les
  photos avec leurs filtres. Banque vide ou base indisponible : les captures d'origine.
- **Traversée choisie** (ajout du 2026-12-12, demandé par l'utilisateur) : une photo peut être
  choisie pour la traversée d'entrée (`SitePhoto.inTunnel`), indépendamment de son filtre. La
  traversée tire alors au hasard parmi les photos choisies, et dans toute la banque tant qu'aucune
  ne l'est.
- **Gestion** : en fond, une photo de la banque **au hasard à chaque page** (jamais deux fois la même
  d'affilée), en couleur, à la taille de l'écran (rognée sur les bords au besoin, choisi le 2026-12-18 au
  lieu de la photo entière bordée d'une copie floue), fondu d'environ 1 s.
- **Accès** : `/api/images/[id]` reste réservé aux comptes connectés, sauf pour les images de la
  banque et des portraits, publiques puisque la vitrine les montre.

## Conséquences

- `sharp` devient une dépendance directe du site (déjà utilisée par Next pour les images).
- Les envois de photos acceptent jusqu'à 20 Mo par fichier (captures 4K en PNG) : la limite des
  actions serveur passe à 25 Mo.
- Une photo ajoutée à la banque est visible de tous sur la vitrine : ne pas y mettre ce qui doit
  rester interne.
