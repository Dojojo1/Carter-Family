# Carter Family — Direction artistique (Phase 03)

**Stack : Next.js 16 (App Router, Turbopack) · React 19 · Tailwind CSS 4 · Motion (`motion/react`).**

## 1. Intention

Une grande famille contemporaine de l'univers GTA RP, vue comme un film : **pouvoir discret, élégance, loyauté, héritage**.
Le site ne crie jamais. Il laisse la photographie, le silence et le noir faire le travail.

Interdits : références ethniques ou communautaires, clichés mafieux, néon, dorures excessives, dégradés décoratifs, cartes répétitives.

## 2. Palette (tokens dans `src/app/globals.css`, bloc `@theme`)

| Token | Hex | Rôle |
|---|---|---|
| `noir` | `#080808` | Fond dominant (> 85 % de la surface) |
| `anthracite` | `#181818` | Cadres photo, états de chargement |
| `or` | `#B89A56` | Accent rare : numéros, filets, focus, un seul mot-clé par écran |
| `ivoire` | `#E7E0D2` | Texte et titres (opacités 35–100 % pour la hiérarchie) |
| `bordeaux` | `#48151D` | Profondeur : multiplie les photographies, halo de l'espace privé, filet des citations |

L'or n'est jamais une surface ni un dégradé. Le bordeaux n'apparaît qu'en mélange (`mix-blend-multiply`) ou en halo.

## 3. Typographie

- **Cormorant Garamond** (display) — titres, devises, chiffres romains. Graisse 300, italique pour la voix intime.
- **Hanken Grotesk** (texte) — corps en 300, micro-libellés (`.eyebrow`, 12 px) en capitales espacées.
- Polices embarquées via npm (`@fontsource-variable/*`, voir `src/styles/fonts.ts`) : aucun appel réseau vers Google Fonts, rendu identique en Next.js et dans l'aperçu.
- Dans `<Heading text="…">`, un mot précédé de `_` est rendu en italique atténué.

## 4. Photographie

Toutes les images reçoivent le même traitement CSS : désaturation partielle, contraste léger, luminosité basse, teinte bordeaux en multiplication, vignette, grain animé. Une vraie photo s'intègre donc sans retouche préalable.
Contour intérieur `1px` ivoire à 8 % (`.photo-edge`). Taille de texte minimale : 12 px.

## 5. Séquence d'entrée

Trois temps, dans `src/components/intro/Intro.tsx` :

1. **Page d'entrée** : plein écran, noir, **sans photographie**. Deux lueurs (or / bordeaux) qui dérivent à deux profondeurs de parallaxe au pointeur, faisceau de lumière qui respire, grain et vignette. Nom en haut (« CARTER » majuscules, « family » en italique or, interlettrage qui se resserre à l'apparition), bouton **ENTRER** centré exactement, lien « Passer l'introduction » en bas à droite ; aucun menu.
2. **Survol du bouton** : filet fin or, remplissage ivoire qui monte, interlettrage qui s'ouvre, texte qui passe en noir. Focus clavier identique.
3. **Traversée photographique** (`src/components/intro/PhotoFlight.tsx`, 4,4 s) : au clic, le bouton et le titre se fondent (0,8 s) pendant que la traversée apparaît. Dix photographies en perspective (`perspective: 900px`) aux positions définies dans `LAYOUT` ; la caméra avance de 2800 px avec un léger roulis et un léger lacet ; les cadres apparaissent dans la profondeur, s'estompent en passant la caméra. Lueur ivoire au centre puis fondu final (`layer`) sur le fond de l'accueil.
4. **Dévoilement** : le fond de l'accueil (`HeroBackdrop`) est le même composant que dans la section Accueil : la traversée se dissout sans raccord, puis le titre « CARTER family » se lève.

Les styles de la traversée sont les classes `.pf-*` (`.pf-root`, `.pf-stage`, `.pf-world`, `.pf-frame`, `.pf-flash`, `.pf-skip`) dans `globals.css`.

Performance : transformations et opacité uniquement, aucune dépendance 3D, versions allégées 4:5 des photos préchargées pendant la page d'entrée, 7 photos sur mobile.

Passer : « Accéder directement au site » (page d'entrée), « Passer » (traversée), ou `Échap`. Mémorisation `localStorage["carter-family:intro-seen"]` ; l'intro n'est plus imposée ensuite. Revoir : lien en pied de page, ou `/?intro`.
`prefers-reduced-motion` : la traversée est sautée (fondu direct vers le site), animations CSS neutralisées, `MotionConfig reducedMotion="user"`.

## 6. Site

| Section | Composition |
|---|---|
| Accueil | Photo plein cadre en parallaxe ; « CARTER » majuscules / « family » italique décalé ; devises sur filet avec trait animé. |
| Notre histoire | Cadre photo fixe à gauche qui change avec le chapitre (rideau), chapitres I–III à droite. Mobile : photo dans chaque chapitre. |
| Nos valeurs | Trois panneaux verticaux qui s'ouvrent au survol/focus (noir & blanc → couleur, teinte bordeaux). Mobile : empilés. |
| La famille | Portraits en grille décalée, parallaxe interne, noir & blanc → couleur au survol ; nom + rôle. |
| Notre héritage | Mot géant en contour piloté par le scroll (arrive entier, puis glisse), deux photos superposées, citation, trois piliers. |
| Nos activités | Liste éditoriale à accordéon + aperçu photo fixe synchronisé (mobile : photo dans l'élément ouvert). |
| Les archives | Mosaïque, filtres animés (`layoutId`), visionneuse (← → Échap, focus rendu). |
| Espace privé | Porte symbolique, halo bordeaux, bouton « Accès réservé » sans authentification. |

Navigation : barre minimale (signature, section en cours, Menu), progression de lecture en filet or, menu plein écran en rideau, lien « Aller au contenu ». Le site est `inert` tant que l'introduction est affichée.

## 7. Micro-interactions & finition

Pressions `scale(0.96–0.98)` ; transitions ciblées (jamais `transition: all`) ; courbe `ease-expo` ; zones tactiles ≥ 40 px ; `text-wrap: balance/pretty` ; chiffres tabulaires ; focus visible or.

## 8. Architecture Next.js

```
next.config.ts                 ← configuration Next
postcss.config.mjs             ← Tailwind 4 pour Next (l'aperçu Vite utilise @tailwindcss/vite)
src/app/layout.tsx             ← <html lang="fr">, metadata, polices, CSS global
src/app/page.tsx               ← composant SERVEUR : getVitrineContent() → <Vitrine content={…}/>
src/app/globals.css            ← tokens, polices, animations, classes .pf-* (partagé avec l'aperçu)
src/app/icon.svg               ← icône provisoire (à remplacer par le logo)
src/lib/vitrine.ts             ← accès aux contenus (aujourd'hui local ; demain API / base de données)
src/config/types.ts            ← types sérialisables des contenus
src/config/assets.ts           ← TOUTES les photos (emplacements), logo, devises, photos de la traversée
src/config/content.ts          ← TOUS les textes, membres, activités, archives
src/components/Vitrine.tsx     ← racine cliente : intro, navigation, sections
src/components/intro/Intro.tsx ← page d'entrée + enchaînement
src/components/intro/PhotoFlight.tsx ← traversée photographique (composant fourni)
src/components/site/           ← sections
src/components/ui/             ← Picture, Wordmark, HeroBackdrop, primitives Motion (Reveal, Heading, ParallaxPhoto, RevealPhoto…)
src/styles/fonts.ts            ← polices embarquées
src/utils/                     ← cn, intro (mémorisation), hook SSR-safe
```

- Les contenus sont des **données sérialisables** préparées par le composant serveur et transmises aux composants client : brancher l'API ou la base de données se fait dans `getVitrineContent()` sans toucher aux composants.
- Le rendu serveur inclut déjà tous les textes (SEO). L'intro est affichée dans le HTML ; la mémorisation est lue avant le premier affichage (`useLayoutEffect` isomorphe), sans clignotement.
- `PhotoFlight` lit `onDone` par l'intermédiaire d'une ref : un rendu du parent ne redémarre pas l'animation. Sur écran ≤ 700 px, `MOBILE_SPREAD` (1,35) écarte et agrandit les cadres.
- `RevealPhoto` observe un conteneur non rogné : un élément entièrement masqué par `clip-path` ne déclenche pas forcément l'observateur d'intersection.

### Commandes

| Action | Commande |
|---|---|
| Développement Next.js | `npx next dev` |
| Build de production | `npx next build` puis `npx next start` |
| Aperçu de cet environnement | `npm run build` (Vite, fichier unique `dist/index.html`) |

Les scripts `package.json` (`dev`, `build`, `preview`) restent ceux de l'aperçu Vite : cet environnement ne sert qu'un seul fichier HTML. Dans un dépôt Next.js standard, utiliser les scripts usuels (`next dev`, `next build`, `next start`). Les fichiers strictement réservés à l'aperçu sont `vite.config.ts`, `index.html`, `src/main.tsx` et `src/App.tsx` ; les supprimer n'affecte pas l'application Next.

## 9. Remplacement des ressources

- **Photo** : dans `src/config/assets.ts`, remplacer un `stock(...)` par `own("/images/membres/01.jpg", "Texte alternatif", "50% 20%")` (fichier déposé dans `public/images/`). `thumb` (version allégée 4:5) est facultative ; sans elle, `src` est utilisée partout.
- **Traversée** : la liste `tunnel` (10 photos au plus, 7 sur mobile) détermine les photographies et leur ordre de passage. Les cadres sont au format 4:5 avec recadrage centré.
- **Logo** : renseigner `brand.logo` → remplace la signature typographique (navigation, pied de page) et s'affiche dans l'accueil. Remplacer aussi `src/app/icon.svg`.
- **Membres** : `members` dans `content.ts` (`name`, `role`, `photo`).
- **Textes** marqués PROVISOIRE : à remplacer par les textes officiels. Les intitulés d'activités sont génériques.
- **`next/image`** : le composant unique `src/components/ui/Picture.tsx` suffit à passer à `next/image` (mêmes props `photo`, `eager`, `className`) ; ajouter alors `images.remotePatterns` pour les URL distantes éventuelles.

## 10. État actuel des contenus

Les photographies sont des **visuels d'ambiance provisoires** (banque Pexels, choisis sans cliché : pas de cigare, pas de néon), sans lien avec de vrais membres. Aucun membre, événement, date, logo ou historique officiel n'a été inventé : membres « Membre 01… », légendes « légende à renseigner », icône neutre.

## En-têtes de section (variation)
Chaque section ouvre différemment, sans repère numéroté (le menu indique déjà la section) :
- Histoire : titre sur deux lignes, seconde ligne décalée et en italique.
- Valeurs : titre centré, filet doré vertical qui descend vers les trois panneaux.
- Famille : titre aligné à droite, texte à gauche.
- Héritage : titre sous le grand mot en contour.
- Activités : titre plus petit, texte en regard.
- Archives : très grand titre, texte repoussé à droite.
- Espace privé : titre court centré, sans repère.
Le composant `Heading` accepte `|` (saut de ligne), `>` (ligne décalée) et `~` (ligne entière en italique).

## Photographies
Les 16 captures fournies sont dans `public/images/carter/` : `gNN.webp` (plein format), `tNN.webp` (vignettes 4:5 de la traversée) et `m1`–`m3.webp` (portraits recadrés). Elles sont étalonnées : rouges ramenés vers un bordeaux profond (saturation et luminosité réduites), images très sombres légèrement relevées. Branchement dans `src/config/assets.ts` (`gallery`, `memberPhotos`, `cover`, `tunnel`) et `src/config/content.ts`. Seuls 3 portraits existent : les noms et rôles restent à renseigner (`Membre 01` à `03`).
