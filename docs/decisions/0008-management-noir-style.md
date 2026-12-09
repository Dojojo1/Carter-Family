# 0008 — Style « noir » pour l'espace de gestion

Statut : acceptée par l'utilisateur (2026-12-08, choix sur trois maquettes de styles différents).

## Contexte

L'utilisateur trouvait la gestion fade et mal organisée. Un simple changement de couleurs et un style
« gamer » ont été refusés ; il voulait une vraie direction, côté mafia, sans copier son logo.

## Décision

- Style C « noir », luxe discret : fond quasi noir, encre ivoire, gris, une seule couleur vive (rouge)
  pour ce qui cloche. Aucun arrondi, aucune ombre ni lueur ; filets de 1 px ; photos en noir et blanc.
- Polices auto-hébergées via Fontsource : Bodoni Moda (titres, grands chiffres) et Inter Tight (texte).
  Elles remplacent Archivo et Big Shoulders Stencil, retirées des dépendances.
- Navigation : barre latérale fixe sur ordinateur (mot-symbole dessiné en SVG, pas l'image du logo ;
  compte en bas), onglets horizontaux défilants sous un en-tête sur téléphone. Les longues pages se découpent en sous-vues `?vue=` (Stock pour commencer).
- Accueil recomposé : semaine, marchandise, écarts à justifier, classement, caisse sur huit semaines,
  agenda (`src/server/dashboard.ts`).
- Fonctions, routes et permissions inchangées. Le site vitrine garde son propre style.

## Conséquences

Jetons de couleur et polices de la gestion dans `globals.css` (`.gestion-root`) ; classes partagées dans
`components/gestion/styles.ts` et `bits.tsx`. Les maquettes restent locales (`.impeccable/`, ignoré par git).
