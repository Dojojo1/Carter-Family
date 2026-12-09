# Historique

## 2026-12-09 — GSAP et SplitText

Ajout de `gsap` 3.15.1 et `@gsap/react` 2.1.2 ([ADR 0009](decisions/0009-gsap.md)) et du composant SplitText de
React Bits en TypeScript (`src/components/ui/SplitText.tsx`), copié sans initialiser shadcn. Pas encore utilisé
dans une page.

## 2026-12-08 — Barre latérale de la gestion

À la demande, la navigation de la gestion repasse en barre latérale sur ordinateur (style noir : couronne,
CARTER famiglia, onglets avec icônes fines, compte en bas). Sur téléphone, les onglets restent en haut.
Les mises en page à plusieurs colonnes s'ouvrent à partir de 1280 px pour laisser la place à la barre.
Contrôles : build, typecheck, lint, format, 50 tests, 3 e2e ; vérifié en 1440, 1280, 1024 et 390 px.

## 2026-12-08 — Gestion en style « noir »

Refonte complète du look de la gestion ([ADR 0008](decisions/0008-management-noir-style.md)) : noir et ivoire,
Bodoni Moda et Inter Tight, filets fins, aucun arrondi, rouge seulement pour les écarts. Onglets horizontaux
sous un en-tête (couronne, « CARTER famiglia ») avec le nombre d'écarts sur Justifications. Accueil recomposé :
semaine, marchandise, écarts à justifier, classement, caisse sur huit semaines, agenda. Stock découpé en
sous-vues (stock, mouvements, saisie, entrepôts, catalogue). Champs soulignés, boutons secondaires en liens.
Fonctions et permissions inchangées. Archivo et Big Shoulders Stencil retirées.
Contrôles : build, typecheck, lint, format, 50 tests, 3 e2e, db:validate, check:structure ;
vérifié à l'écran en 1440 px et 390 px.

## 2026-12-08 — Activités sur deux colonnes

Page Activités : dernières déclarations à gauche, formulaire à droite (au-dessus sur mobile). Le formulaire
suit 4 étapes numérotées (Quoi, Qui, Objets, Argent). Chaque ligne d'objet est une petite carte ; les
retraits récents forment une liste compacte et disparaissent une fois rattachés.
Contrôles : typecheck, lint, format, 50 tests ; vérifié en 1440 px et 390 px.

## 2026-12-08 — Données d'exemple

`pnpm gestion:demo` ajoute en local 5 membres fictifs, 17 objets du catalogue et un « Entrepôt démo »
avec un stock de départ et 5 retraits récents. Relancer la commande ne crée pas de doublon.
`pnpm gestion:demo --retirer` enlève exactement ces données.
Contrôles : typecheck, lint, format.

## 2026-12-08 — Formulaires qui gardent la saisie

Après une erreur, les formulaires de la gestion ne se vident plus (React les vidait après chaque envoi) ;
ils se vident seulement après un succès. Message plus clair quand une ligne d'objet n'a pas d'objet choisi.
Contrôles : typecheck, lint, format, 50 tests ; vérifié dans un navigateur (erreur affichée, saisie gardée).

## 2026-12-08 — Les onglets de la gestion

Suite du plan ([ADR 0007](decisions/0007-stock-activities-accounting.md)). Menu : Tableau de bord, Mon espace,
Membres, Stock, Activités, Justifications, Comptabilité, Classement, Agenda, Le conseil des Accès, Réglages.

- **Stock** : objets (catégorie, règle, seuils, prix), entrepôts liés à leur salon registre, stock calculé
  à partir des mouvements, alertes, derniers mouvements, ajout à la main et inventaire.
  Le bot lit les embeds des registres et les envoie par `POST /api/bot/movements`, une seule fois par message.
  Un objet inconnu est créé dans « Divers ».
- **Activités** : vente PNJ, transac (vente ou achat), labo, récolte, action, braquage. Une déclaration porte
  ses participants, ses objets sortis ou produits et son gain ; les retraits des 2 dernières heures se
  rattachent en un clic. Le gain crée l'écriture comptable.
- **Justifications** : en main = retiré + produit − reposé − sorti déclaré. Les écarts au-delà de la
  tolérance peuvent être validés (soldés) ou mis en attente d'explication. Rapprochement de la semaine.
- **Comptabilité** : entrées, sorties, bénéfice de la semaine comparé à la précédente, caisse propre et sale,
  blanchiments (taux calculé), historique sur 8 semaines, écritures.
- **Classement** : scores de la semaine (labos, récolte, drogue vendue, actions, braquages, gains), quotas par
  grade. Les avertissements automatiques sont posés à la clôture du dimanche minuit (heure de Paris).
- **Mon espace** et espace perso d'un membre : photo de profil (stockée en base), quotas, objets en main,
  explications demandées, avertissements (ajout et retrait). Compte relié à son personnage dans le conseil.
- **Agenda** : événements perso ou famille, rappel, répétition chaque semaine.
- **Réglages** : tolérance des écarts et identifiants Discord.
- 11 nouveaux droits par grade ; la grille des droits affiche une ligne par droit.
- Composant `TreeNav` ajouté dans `components/ui` (pas encore utilisé).

Contrôles : 4 builds, typecheck, lint, format, 50 tests, 3 E2E, structure et schéma Prisma réussis.
Parcours essayé dans un navigateur avec des données d'essai, supprimées ensuite : retraits envoyés par la
route du bot (doublon ignoré, salon inconnu ignoré), vente déclarée, écart, blanchiment, agenda.

## 2026-12-08 — Grades tirés des rôles Discord

Plan produit écrit ([PLAN.md](PLAN.md)) et première étape faite ([ADR 0006](decisions/0006-grades-from-discord-roles.md)).

- Le bot lit tous les rôles du serveur (intent `Guilds` seul), à la connexion et à chaque changement de
  rôle (rafales regroupées), et les envoie au site par `PUT /api/bot/roles`. Cette route est protégée
  par le credential de service et le contrat partagé. Sans token, le bot reste hors ligne.
- « Le conseil des Accès » : section « Grades du serveur Discord ». On y coche les rôles qui sont des
  grades. Ces grades suivent le nom et l'ordre Discord ; leurs droits se cochent dans « Droits par grade ».
  Les grades créés à la main restent possibles, placés après.
- Base : table `DiscordRole`, champ `Grade.discordRoleId` (migration `discord_roles`).
- `pnpm bot:roles-demo` envoie des rôles d'exemple au site local pour essayer sans Discord.

Contrôles : 4 builds, typecheck, lint, format, 38 tests, 3 E2E, structure et schéma Prisma réussis.
Route essayée en local : refus 401 sans clé ou avec une mauvaise clé. La démo a été envoyée deux fois,
puis la page a été vérifiée dans un navigateur.

## 2026-12-08 — Le conseil des Accès

Pages « Comptes » et « Grades et droits » réunies en une seule, « Le conseil des Accès »
(`/gestion/conseil`) : comptes en haut, droits par grade et hiérarchie en dessous ; chaque partie reste
réservée au droit correspondant (gérer les comptes, gérer les autorisations). Menu réduit à trois
entrées : Tableau de bord, Membres, Le conseil des Accès. Les anciennes adresses redirigent vers la
nouvelle page.
Contrôles : 4 builds, typecheck, lint, format, 31 tests, 3 E2E et structure réussis.

## 2026-12-08 — Nature morte dans la barre latérale

Visuel fourni (whisky, cigare, couronne, lettre au sceau CF) en fond de la barre latérale, calé en bas :
il commence toujours sous le menu, se fond depuis le haut, et un voile en pied garde « Voir le site
vitrine » lisible. `barre-laterale.webp` (61 Ko).
Contrôles : 4 builds, typecheck, lint, format, 31 tests, 3 E2E et structure réussis.

## 2026-12-08 — Logo officiel de la gestion

Logo fourni (blason, « Carter Family », « Système de gestion », filet) en tête de la barre latérale, à la
place du blason redessiné et des textes. Filet doré fourni utilisé pour tous les ornements (bas de la
barre, sous les titres de page). Images détourées et converties en WebP : `logo.webp` (123 Ko),
`filet.webp` (9 Ko). `Crest.tsx` supprimé.
Contrôles : 4 builds, typecheck, lint, format, 31 tests, 3 E2E et structure réussis.

## 2026-12-08 — Barre latérale sans cadre

Cadre retiré en haut, en bas et à gauche : il ne reste qu'un filet doré sur toute la hauteur, entre la
barre et le contenu.
Contrôles : 4 builds, typecheck, lint, format, 31 tests, 3 E2E et structure réussis.

## 2026-12-08 — Barre latérale dessinée, sans image

Visuel marbre et lions retiré (découpe et logo jugés mauvais). La barre est désormais entièrement
dessinée : fond noir velouté à peine réchauffé en haut, double filet doré avec coins à volutes et
losanges, blason vectoriel fidèle au logo des photos (couronne, lauriers ouverts, monogramme CF) en or
métallique (`Crest.tsx`). Images `cadre.webp` et `blason.webp` supprimées.
Contrôles : 4 builds, typecheck, lint, format, 31 tests, 3 E2E et structure réussis.

## 2026-12-08 — Barre latérale refaite d'après la maquette

Le visuel fourni est désormais découpé en deux : le cadre doré sur marbre (9 parties, coins intacts,
blason retiré) et le blason aux lions, affiché à sa vraie taille (214 px) et fondu dans le marbre.
Barre élargie à 300 px ; « Carter Family » en petites capitales or métallique, « Système de gestion »
espacé, filets ornementaux ; marbre voilé derrière le menu pour la lecture ; entrée active bordeaux en
pointe de flèche avec liseré or rosé (même forme au survol). En-tête recalibré : titre plus mesuré,
placé sous le blason de la photo ; contenu jusqu'à 1 320 px. Badge de développement Next déplacé à
droite (`devIndicators`), il chevauchait la barre.
Contrôles : 4 builds, typecheck, lint, format, 31 tests, 3 E2E et structure réussis.

## 2026-12-08 — Barre latérale en marbre et photos fondues

Barre latérale sur le visuel fourni (marbre, cadre doré, blason aux lions), découpé en 9 parties avec
`border-image` : blason et coins gardent leurs proportions, le marbre s'adapte à la hauteur. Les photos
d'en-tête ne sont plus encadrées : elles se fondent dans le haut de la page. Une image cohérente par page
(bureau pour le tableau de bord, en fondu avec les autres ; conseil pour Membres ; hall pour Comptes ;
coffre pour Grades et droits), reprise dans les cartes de chiffres. Blason SVG retiré, filet ornemental
déplacé dans `Ornament.tsx`.
Contrôles : 4 builds, typecheck, lint, format, 31 tests, 3 E2E et structure réussis.

## 2026-12-08 — Bannières en fondu dans la gestion

Quatre visuels de la famille (bureau, salle du conseil, hall, coffre) dans `public/images/gestion/`,
en WebP (moins de 200 Ko chacun). En-tête de chaque page remplacé par une bannière encadrée : les images
se succèdent en fondu (7 s, transition 1,8 s, image fixe si « réduire les animations »), titre posé en bas
à gauche ; chaque page commence par une image différente. Le contenu suit directement la bannière.
Contrôles : 4 builds, typecheck, lint, format, 31 tests, 3 E2E et structure réussis.

## 2026-12-08 — Gestion : direction « cabinet de la famille »

Barre latérale à cadre orné : blason au monogramme « CF », « Carter Family » en petites capitales,
« Système de gestion », filets ornementaux ; libellés en serif et élément actif bordeaux. Menu de compte
avec nom et grade. Accueil « Bienvenue, … » sur une photo plus haute, cartes de chiffres sur photo
fondue, surfaces à liseré doré, titres de section soulignés, bordeaux dans la répartition par grade.
Contrôles : 4 builds, typecheck, lint, format, 31 tests, 3 E2E et structure réussis.

## 2026-12-08 — Gestion plus fidèle à la maquette

Photo d'en-tête plus lumineuse, titres et textes plus grands, couronne pleine pour le propriétaire ;
cartes avec un fin liseré visible ; chiffres en serif dans de grandes tuiles brun doré ; vert avec ▲
réservé aux vraies hausses ; séparateurs dans l'activité récente ; élément actif de la barre latérale
en brun chaud plein ; blason et libellés agrandis.
Contrôles : 4 builds, typecheck, lint, format, 31 tests, 3 E2E et structure réussis.

## 2026-12-08 — Tableau de bord de la gestion

Nouvelle mise en page inspirée de la maquette fournie : blason et « Gestion de la famille » dans la barre
latérale, élément actif en dégradé or, photo d'en-tête étendue derrière le haut de page, menu de compte
en haut à droite. Tableau de bord sur données réelles : chiffres (dont nouveaux membres de la semaine),
activité récente (ajouts de membres, fiches mises à jour, comptes créés), anneau de répartition par grade
et compte par statut. Calculs dans `src/server/dashboard.ts`.
Contrôles : 4 builds, typecheck, lint, format, 31 tests, 3 E2E et structure réussis.

## 2026-12-08 — Photos dans la gestion

Bandeaux photo façon site vitrine en tête de chaque page (photo de la famille, dégradé, grain, zoom lent
coupé si « réduire les animations ») ; accueil avec devise et portraits ; connexion sur le collage flouté
de l'intro avec cadre en verre fumé. Images servies par `next/image`.
Contrôles : 4 builds, typecheck, lint, format, 31 tests, 3 E2E et structure réussis.

## 2026-12-08 — Direction artistique de la gestion

Gestion alignée sur le site vitrine (noir, ivoire, or, titres Cormorant) : barre latérale fixe et
défilante (tiroir sur mobile), surfaces à ombre fine, rayons 16/10 px concentriques, champs et boutons
de 44 px, retour au clic (`scale 0.96`), chiffres alignés, entrée de page discrète (désactivée si
« réduire les animations »). `DATABASE_POOL_MAX` (1 avec la base locale `prisma dev`, qui n'accepte
qu'une connexion). Contrôles : 4 builds, typecheck, lint, format, 31 tests, 3 E2E, Prisma et structure réussis.

## 2026-12-08 — Espace de gestion

Connexion par identifiant et mot de passe (scrypt, cookie signé, essais limités), changement obligatoire
du mot de passe provisoire. Pages Membres (ajout, modification, suppression), Comptes (création avec mot de
passe provisoire, grade, réinitialisation) et Autorisations (grille de cases par grade, grades renommables
et ordonnés). Tables Prisma `Grade`, `Account`, `Member` ; base locale via `pnpm db:local` ;
`pnpm gestion:owner`. `check:structure` accepte les `.env` ignorés par Git (ADR 0005).
Contrôles : 4 builds, typecheck, lint, format, 31 tests, 3 E2E, Prisma et structure réussis.

## 2026-12-08 — API intégrée au site

`apps/api` supprimée : `/api/health` et `/api/ready` servis par le site, code serveur dans
`apps/website/src/server` (seul accès à la base). `auth` déplacé dans le site, `logger` et `api-client`
dans le bot, qui appelle désormais le site (port 3000). Docker, Compose, Playwright et docs alignés (ADR 0004).
Contrôles : 4 builds, typecheck, lint, format, 26 tests, 3 E2E, Prisma et structure réussis.

## 2026-12-08 — Finitions visuelles

Intro : collage flouté avec brouillage de vieille télé (canvas), « sursaut » du signal au clic sur
« Entrer », fondu vers la traversée photo (allongée à 6,5 s, brouillée elle aussi). Titre « CARTER family »
décodé lettre à lettre, plus lentement. Menu plein écran remplacé par des liens discrets à droite,
un bouton « Gestion » et un petit menu déroulant sur mobile. « Notre histoire » : fondu de 1,8 s entre photos.

## 2026-12-08 — Import du site vitrine

Site vitrine de `carter-family-showcase` intégré à `apps/website` (composants, contenus, photos WebP,
polices). Code adapté aux règles TypeScript strictes et aux règles des hooks React ; `no-img-element`
désactivé seulement dans les 3 fichiers d'images (fondu/animation 3D). E2E de la page d'accueil ajouté.

## 2026-12-08 — Documentation allégée

22 documents regroupés en 5 (ARCHITECTURE, SECURITY, DEPLOYMENT, STATUS, CHANGELOG) + décisions.
AGENTS.md réduit ; inventaire des skills remplacé par une liste courte. Dossier de suivi APEX supprimé (copie dans .tmp/agents-old).

## 2026-12-08 — Simplification

management fusionné dans website (`/gestion`), packages ui/utils supprimés, validation fusionné
dans contracts (ADR 0003). Correction Compose : `API_BASE_URL` au lieu de `API_INTERNAL_URL`.
Contrôles : 8 builds, typecheck, lint, format, 40 tests, 2 E2E, Prisma et structure réussis.

## 2026-12-08 — Git et authentification

Dépôt Git initialisé. Auth.js v5 encore en bêta : maintien de next-auth 4.24.15 (ADR 0002).

## 2026-12-08 — Clôture phase 02

Build, typecheck, lint, formatage, 40 tests Vitest, 2 E2E Playwright, validation Prisma,
contrôle de structure et audit de production réussis. Bot vérifié hors ligne.
Corrections : import NextAuth Discord, configuration TypeScript ciblée Next (ADR 0001),
types Node du bot épinglés en 25.9.12, erreurs de typage API/api-client, accents corrompus,
masquage des secrets OAuth dans les logs, duplication de validation retirée du bot,
contrôle de structure adapté à l'installation. Prototype phase 03 déplacé dans .tmp.
Limite : Docker absent, images non construites.

## 2026-12-05 — Fondations

Création de la structure monorepo, configurations préparatoires, exemples d'environnement,
schéma Prisma sans modèles et documentation permanente en français.
Recensement des skills natifs/plugins disponibles, sans installation.
Vérification des versions par métadonnées npm ; exclusion de TypeScript 7 et de Prisma 8 RC.
Aucune interface, donnée, intégration ou infrastructure fonctionnelle.

Vérifications finales : contrôle natif réussi (104 dossiers, 25 JSON et 25 liens locaux),
syntaxe des 7 fichiers .mjs validée par node --check, aucun diagnostic éditeur signalé.
Inventaire final : 68 fichiers, dont 22 documents Markdown ; quatre applications et dix packages.
Absence confirmée de node_modules, lockfile et fichiers .env réels.
Les contrôles de typage, lint, build et tests applicatifs n'ont pas été exécutés,
car les dépendances ne sont pas installées et aucun programme applicatif n'existe.
