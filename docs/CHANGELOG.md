# Historique

## 2027-01-02 — Vitrine : affichage et animations

- Titre de l'accueil : les lettres gardent leur place pendant le décryptage, sans gros blocs, et le
  titre ne s'affiche plus en clair avant de se brouiller. Il tient aussi sur les écrans peu hauts.
- Traversée : plus de photo qui devient noire (images « en caractères » qui n'existaient pas).
- Nos valeurs : « Honneur » n'est plus coupé dans les colonnes étroites.
- Nos activités : la liste ne bouge plus sous le curseur ; le texte est aligné sur son titre.
- Photos : zoom progressif au survol et apparition en fondu (Valeurs, Famille, Archives).
- Visionneuse des archives : les flèches gardent le focus du clavier d'une photo à l'autre.
- Menu : le bouton « Gestion » ne déborde plus sur les écrans d'environ 1024 px.
- « Revoir l'introduction » se termine sur l'accueil, plus sur le bas de la page.
- Espace privé : « Accès réservé » ouvre la gestion.
- Bas de page : la mention « Visuels provisoires » est retirée.
- Famille : texte de présentation définitif à la place de « seront présentés ici ».

## 2027-01-02 — Absences, présence, groupes, historique et notes privées

- Mon espace → Absences : premier et dernier jour, raison. À partir de 3 jours d'absence dans la
  semaine, pas d'avertissement automatique de quota ; la page Membres montre qui est absent et jusqu'à quand (ADR 0040).
- Agenda : Présent, Peut-être ou Absent à chaque événement famille, avec les noms.
- Contrats → Groupes : allié, neutre ou ennemi, contact, téléphone, notes ; groupe ajouté à la main.
- Espace d'un membre → Historique : arrivée, grades, statuts, avertissements, absences.
- Notes privées sur les membres et les groupes, pour les grades cochés dans le Conseil
  (« Voir et écrire les notes privées »).

## 2027-01-02 — Coffres : salons « logs_… »

- Un salon Discord dont le nom commence par `logs_` a son coffre tout seul, comme `entrepot-…` :
  `logs_cave1` devient « Cave 1 », `logs_patate1` « Patate 1 ». `logs-moderation` (tiret) reste ignoré.

## 2026-12-29 — Copies de construction trop lourdes

- Les copies gardées par Turborepo (`.turbo/cache`) n’embarquent plus les fichiers du site local
  (`.next/dev`) : le dossier avait atteint 40 Go.

## 2026-12-28 — Membres : deux onglets

- La page Membres a deux onglets, « Liste » et « Ajouter un membre », à la place du bloc repliable
  en haut. La date et l'heure sont dans le cadre de la liste.

## 2026-12-26 — Armes : vérifier les coffres

- Bouton « Relire les registres » dans Armes (ADR 0039) : le bot relit les salons des coffres
  depuis la dernière vérification (tout l'historique la première fois), ajoute les dépôts et
  retraits manqués et replace les armes. Les armes marquées « Sortie » à tort se corrigent ainsi.
- Les armes blanches quittent la page Armes : elles sont comptées dans le Stock, par coffre, comme
  les autres objets (les registres ne les suivent plus une par une).
- Sous le lieu d'une arme : « Sortie le … » avec la date de sortie, ou « Pas dans le registre »
  quand aucun dépôt ni retrait des registres ne l'a placée.
- « Sortie par » montre le nom lu dans le registre, même pour quelqu'un sans fiche membre ; la
  vérification des coffres le reprend pour les armes déjà sorties.
- Le nom d'un coffre tiré de son salon ne garde que le lieu : « logs-entrepot-labo » devient
  « Entrepôt labo ».

## 2026-12-26 — Comptabilité : récapitulatif de la semaine

- Le graphique du bénéfice des 8 dernières semaines laisse la place à un tableau, membre par
  membre : ce qu'il a rapporté, ce qui lui est dû (ou payé) et son quota, « pas fait » dès qu'un
  seul quota manque (avec le détail). Semaine en cours ou semaine passée.

## 2026-12-26 — Cartes d'arrivée et de départ : plus de mots à insérer

- En plus de {nom} : {pseudo}, {membres} (nombre de membres du serveur), {serveur} et {date}. La
  liste est affichée en haut de Réglages > Arrivées et départs.
- Un ticket dont le salon est supprimé à la main sur Discord part aux archives (« Salon supprimé
  sur Discord ») : la personne peut en rouvrir un, même si le bot était éteint au moment de la
  suppression.
- Les salons de ticket s’appellent « 👤┃prenom-nom ». « Déjà un ticket ouvert » est vérifié par le
  site seul (plus de devinette sur le nom des salons).
- « Fermer le ticket » est rouge et demande confirmation (« Oui, fermer » / « Annuler »), visible
  par la personne seule.

## 2026-12-24 — Règlement avec bouton qui donne le rôle

- Nouvel onglet Réglages > Règlement (ADR 0038) : salon, rôle, titre, texte (le règlement de la
  famille par défaut), bouton. « Publier le règlement » le poste ; un clic sur « J’accepte le
  règlement » donne le rôle choisi, et seulement celui-là.

## 2026-12-24 — Recrutement : le ticket d'abord, le formulaire à son rythme

- « Candidater » ouvre tout de suite le ticket (ADR 0037), avec le formulaire en message normal
  dedans, utilisable par le candidat seul. Une partie à la fois, avec « Précédent » et « Suivant » :
  chacune s'enregistre dès qu'elle est validée, même incomplète, se rouvre préremplie plus tard, et
  la suivante s'affiche. « Envoyer ma candidature » (quand tout l'obligatoire est rempli) poste le
  récapitulatif et prévient les recruteurs.
- La page Recrutement affiche « Formulaire en cours » pour un ticket pas encore envoyé.
- Les petites réponses du bot visibles par soi seul (« Ton ticket est ouvert », « C’est noté »,
  refus) s'effacent après 30 secondes ; le formulaire reste.

## 2026-12-24 — Rôles des tickets : seulement ceux des grades

- Réglages › Recrutement ne propose plus que les rôles Discord liés à un grade de la gestion (un
  rôle déjà coché reste affiché pour pouvoir le décocher).
- Arrivées, départs, cartes et test ont leur propre onglet « Arrivées et départs » dans Réglages.

## 2026-12-24 — Cartes : écritures gothiques et cursives

- Une ligne écrite en lettres spéciales copiées d'un générateur (𝔞, 𝖆, 𝓪) garde son style sur la
  carte : gothique, gothique gras ou cursive, avec trois polices libres ajoutées (UnifrakturMaguntia,
  UnifrakturCook, Great Vibes ; licences à côté des fichiers). Les autres écritures restent en
  lettres normales.

## 2026-12-24 — Porte privée du bot : bouton de recrutement et tests envoyés tout de suite

- Le bot ouvre une porte sur le réseau interne (ADR 0036) : « Publier le bouton » et « Envoyer un
  test » y passent et partent aussitôt, avec la réussite ou la raison du refus affichée dans
  Réglages (salon introuvable, droit manquant). Un même ordre reçu deux fois ne publie qu'une fois.
- Bot injoignable ou porte non réglée : il les poste dans la minute, comme avant, et le site le dit.
- Retiré : l'envoi direct par le site avec la clé du bot, essayé plus tôt dans la journée.

## 2026-12-24 — Cartes : longue ligne sur deux lignes

- La ligne sous le grand titre passe sur deux lignes quand elle est longue, au lieu de rapetisser.
- Les limites de longueur comptent les vraies lettres : une lettre d'écriture spéciale (𝔞, 𝕮) ne
  compte plus pour deux.
- Le séparateur « ・ » devient « · », et celui laissé seul au début par un émoji retiré disparaît.

## 2026-12-23 — Arrivées et départs : tout dans l'image

- Le texte des messages d'arrivée et de départ est maintenant dans la carte : petite ligne du haut,
  grand titre, ligne avec `{nom}`, ligne dorée. À l'arrivée, seule la mention de la personne reste
  au-dessus, pour la prévenir.
- Les écritures spéciales (𝕷𝖆 𝖋𝖆𝖒𝖎𝖑𝖑𝖊…) s'affichent en lettres normales sur la carte au lieu de
  petits carrés ; les émojis sont retirés.

## 2026-12-23 — Cartes : textes plus longs

- Grand titre des cartes jusqu'à 60 caractères (au lieu de 30) ; un texte trop long pour la carte
  rapetisse tout seul au lieu d'être coupé.

## 2026-12-23 — Messages d'arrivée et de départ avec une carte

- Comme l'ancien bot : un titre en gras, le texte, puis une image « Bienvenue » ou « Au revoir »
  avec l'avatar de la personne sur une photo de la famille prise au hasard dans la banque.
- Réglables dans Réglages > Recrutement : grand titre et ligne de chaque carte, ligne dorée du bas.
  Le bouton « Envoyer un test » envoie aussi les cartes.

## 2026-12-23 — Texte et couleur du bouton de recrutement

- Réglages > Recrutement : texte du bouton et couleur (bleu, gris, vert ou rouge : les seules
  couleurs que Discord permet). À republier avec « Publier le bouton » après un changement.

## 2026-12-23 — Tester les messages d'arrivée et de départ

- Réglages > Recrutement : bouton « Envoyer un test ». Le bot poste dans la minute les deux
  messages, marqués « [Test] », à ton nom et sans prévenir personne.

## 2026-12-23 — Recrutement et messages d'accueil par le bot de la famille

- Le bot de la famille remplace le bot de tickets : bouton « Candidater », formulaire Discord en
  3 fenêtres (âge hors RP 17 ans minimum), puis un salon privé visible par le candidat et les rôles
  choisis, avec le récapitulatif, les candidatures précédentes et les boutons Accepter, Refuser et
  Fermer ([ADR 0035](decisions/0035-recruitment-tickets-welcome.md)).
- Une personne n'a qu'un ticket ouvert à la fois : le bouton la renvoie vers celui qu'elle a.
- À la fermeture, messages et photos (carte d'identité) sont archivés sur le site avec l'identifiant
  Discord, puis le salon est supprimé. Nouvelle page Recrutement (droit « Voir les candidatures »).
- Messages d'arrivée et de départ. Tout se règle dans Réglages > Recrutement.
- Migration `20261223140000_recruitment` (appliquée au démarrage du site). Le bot doit avoir le
  droit « Gérer les salons ».

## 2026-12-23 — Mon espace : un cadre « Ma semaine »

- Compteurs de la semaine, gains, rémunération et actions de la semaine réunis dans un seul cadre
  « Ma semaine » (« Sa semaine » sur la fiche d'un membre), au lieu de trois morceaux séparés.

## 2026-12-23 — Rangement automatique plus logique

- Nouvelle catégorie « Vêtements » (tenue, haut, chaussures, masque, chapeau, montre, lunettes…).
- Beaucoup plus de mots reconnus : nourriture (menu, burger, eau, soda, café…), armes blanches
  (épée, sabre, poignard, club de golf, lampe torche…), utilitaires (kit de réparation, bidon
  d'essence, téléphone, extincteur…), drogues (morphine, fentanyl).
- Divers se range tout seul à chaque synchronisation du bot avec le site, sans cliquer
  ([ADR 0034](decisions/0034-item-category-check.md)). Migration
  `20261223130000_clothing_category` (appliquée au démarrage du site).

## 2026-12-23 — Catalogue sans les armes

- Stock > Catalogue : les catégories d'armes (Pistolets, Fusils automatiques, Armes lourdes, Armes
  blanches) n'y sont plus, elles ont leur onglet Armes. « À vérifier » et les doublons couvrent
  toujours tous les objets.

## 2026-12-23 — Catalogue : vérification automatique des catégories

- Stock > Catalogue : un cadre « À vérifier » liste les objets rangés par le bot dans une catégorie
  que leur nom ne confirme pas (un extincteur en Drogue), avec une proposition (souvent Divers).
  Pour chacun : « Mettre dans … » ou « C'est bon » ; ou « Tout mettre comme proposé »
  ([ADR 0034](decisions/0034-item-category-check.md)).
- Un objet ajouté ou modifié à la main n'est plus jamais signalé. « Ranger automatiquement » ne
  prend plus exemple sur les objets que le bot a pu mal ranger.
- Migration `20261223120000_item_category_checked` (appliquée au démarrage du site).

## 2026-12-23 — Nouveaux objets : plus de catégorie prise au coffre

- Un objet inconnu lu dans un registre allait dans la catégorie de son coffre quand son nom ne
  disait rien : un extincteur ou une épée sortis d'un coffre « Drogue » finissaient en Drogue. Il va
  maintenant dans « Divers » (le nom reste deviné comme avant : cocaïne, munition, pistolet…)
  ([ADR 0014](decisions/0014-warehouses-from-discord.md)).

## 2026-12-23 — Impulsions lumineuses plus fluides

- La cadence de l'écran est remesurée en continu (la seule mesure, faite pendant le chargement,
  pouvait être fausse et donner des à-coups).
- Écran rapide (plus de 90 Hz) : les impulsions avancent une image d'écran sur deux à 144 Hz, un
  pas régulier. Écran à 60 Hz : le navigateur les anime seul, comme avant.

## 2026-12-23 — Catalogue par catégorie

- Stock > Catalogue : un bouton par catégorie (avec son nombre d'objets) en haut, et seule la
  catégorie choisie s'affiche, au lieu d'une longue liste. « Ranger automatiquement » est dans
  Divers ; un nouvel objet prend par défaut la catégorie affichée.

## 2026-12-23 — Registres « Luna House », doublons du catalogue, calendrier

- Bot : une ligne de registre est lue quel que soit le titre de l'embed. Les coffres titrés du nom
  du lieu (« Luna House »…) étaient ignorés en silence : 7 coffres n'avaient aucun mouvement. Au
  prochain démarrage, le bot relit ces salons depuis le début et rattrape tout.
- Catalogue : un bandeau signale les objets en double (« H-47 » et « H 47 », « Cocaine » et
  « Cocaïne ») avec « Réunir les doublons » : on garde celui qui est rangé, les mouvements, lignes
  d'activité et armes des autres passent dessus. Ajouter ou renommer un objet sous le nom d'un
  autre est refusé.
- Calendrier des dates : affiché au-dessus de tout (il passait sous les cadres suivants et était
  coupé dans les contrats), sous le champ ou au-dessus s'il manque de place.

## 2026-12-23 — Changement de page plus rapide

- Gestion : survoler un lien (menu, onglets, coffres…) prépare la page ; au clic, elle s'affiche
  sans le squelette de chargement ([ADR 0033](decisions/0033-hover-prefetch.md)). Mesuré : 60 à
  130 ms au lieu de 450 à 880 ms.
- Si les données ont changé entre le survol et le clic, la page se met à jour aussitôt.

## 2026-12-23 — Photos : Ctrl+V partout, photo du coffre à agrandir

- Tous les champs photo de la gestion acceptent une image collée (Ctrl+V) : celui qu'on vient de
  survoler ou de cliquer, sinon le seul de la page. L'image remplit le champ comme si on l'avait
  choisie (aperçus inchangés) ; la fenêtre « Ajouter des photos » garde son propre collage.
- Stock > Par coffre : la photo de l'emplacement est une miniature dans le titre du coffre ; un clic
  l'agrandit en plein écran. Les miniatures de la liste des coffres s'agrandissent aussi au clic, et
  Gérer les coffres montre une miniature de chaque photo.
- La photo d'un coffre réservé n'est plus servie aux grades qui ne voient pas ce coffre.

## 2026-12-23 — Coffres réservés à certains grades

- Stock > Gérer les coffres : « Visible par » avec une case par grade ; rien coché, tout le monde
  le voit ([ADR 0032](decisions/0032-hidden-safes.md)). Le propriétaire voit toujours tout.
- Pour les autres grades, le coffre est caché partout : Par coffre, Stock général et Alertes (son
  stock n'est pas compté), Mouvements, Armes rangées dedans, stock de drogue de Mes actions. Le
  rapport de la semaine ne compte que les coffres ouverts à tous.
- Les actions sur un coffre caché (recompter, saisir, photo, modifier, supprimer, y ranger une arme,
  effacer un de ses mouvements) sont refusées côté serveur.
- Migration `20261223100000_hidden_safes` (appliquée au démarrage du site).

## 2026-12-23 — Coffres : photo directe, onglet de gestion

- Stock > Par coffre : « Ajouter une photo de l'emplacement » (ou « Changer la photo ») directement
  sous le titre du coffre choisi, pour les gérants du stock.
- « Gérer les coffres » devient un onglet de Stock (ajouter, modifier, supprimer un coffre et son
  salon), au lieu d'un bloc replié en bas de « Par coffre ».

## 2026-12-23 — Armes : modèle à préciser

- Le jeu écrit « Pistolet » dans les registres pour plusieurs modèles (Colt, Berreta…) : seul le
  numéro de série les distingue. Armes affiche en haut un cadre « Modèle à préciser » avec ces armes
  (gérants du stock) : on choisit le vrai modèle dans un menu (Catalogue et liste de la famille,
  créé au besoin), une seule fois par arme. Les registres la déplacent ensuite sans changer son
  modèle. Noms génériques dans `config/weapon-models.ts`.

## 2026-12-23 — Modèles d'armes de la famille

- Liste des modèles d'armes de la famille dans le site (`config/weapon-models.ts`), chacun dans sa
  catégorie : pistolets ; fusils à pompe et fusils en armes lourdes ; mitraillettes en fusils
  automatiques. Le rangement automatique et les nouveaux objets des registres la suivent.
- Un « / » dans un nom d'objet sépare les noms d'un même modèle : un registre qui écrit
  « Pistolet de combat » rejoint « Glock / Pistolet de combats » (accents, tirets et pluriel ignorés).
  « Pistolet » tout court reste un autre modèle. De même « Pistolet 17 / Glock 17 ».

## 2026-12-23 — Armes blanches mieux reconnues

- « Cran d'arrêt… » et « Marteau » sont reconnus comme armes blanches par le rangement automatique
  (Stock > Catalogue > Divers > « Ranger automatiquement ») et pour les nouveaux objets des registres.

## 2026-12-22 — Textes plus lisibles

- Le gris des textes secondaires est éclairci (#8f8b84 → #b4afa7) : lisible sur les photos du fond,
  toujours en retrait du blanc.
- Les titres argentés et dorés (« Profil », chiffres…) ne sont plus grisés par l'ombre des cadres de
  verre, qui se dessinait par-dessus leur dégradé.

## 2026-12-22 — Effets de la gestion à 60 images par seconde

- Les lumières des pistes dorées, le voyant du menu et l'anneau « Actions notées » avancent à 60
  images par seconde environ au lieu de suivre l'écran : les lumières avancent une image d'écran sur
  deux à 144 Hz (72 par seconde, pas régulier), deux fois moins de rendu pour la carte graphique.
  Essayé à 30 : saccadé.

## 2026-12-22 — Chemins surveillés par Coolify

- Liste des chemins à surveiller pour le site et pour le bot dans
  [infrastructure/coolify/README.md](../infrastructure/coolify/README.md) : un push ne redéploie
  que l'application concernée.
- Version courte (dossiers parents), appliquée dans Coolify ; règle ajoutée aux consignes pour la
  tenir à jour quand un dossier de construction est ajouté.

## 2026-12-22 — Logo dans l'onglet du navigateur

- L'icône de l'onglet (et de l'écran d'accueil sur téléphone) est l'emblème du logo : couronne,
  « CF » et lauriers, sans fond et en pleine taille. L'icône provisoire est retirée.

## 2026-12-22 — Qui est en ligne

- Petit carré avec un point vert collé au bord droit de l'écran, calé sur l'horloge de la page
  (Accueil compris) : au clic, la liste des membres présents sur la gestion glisse hors du bord, sans
  séparation avec l'onglet, avec photo et nom, mise à jour toute seule ; glissement doux (0,5 s)
  ([ADR 0031](decisions/0031-online-presence.md)).

## 2026-12-22 — Rémunération des membres

- Réglages > Rémunération : un pourcentage par type (vente de drogue, transac, braquage, action)
  et le prix d'achat moyen de chaque objet ([ADR 0030](decisions/0030-member-pay.md)).
- Prix d'achat moyen calculé tout seul à partir des transacs « On récupère » d'un seul objet (sinon
  le prix moyen du Stock). Une vente rémunère sur le bénéfice, un braquage ou une action sur le
  gain ; la part est partagée entre les participants.
- Rémunération de la semaine affichée dans La semaine (colonne), Mon espace et Comptabilité >
  Rémunération (semaine passée et en cours). « Payer » la sort en argent sale dans la compta ;
  supprimer l'écriture dans le Journal annule le paiement.

## 2026-12-22 — Blanchiment au taux, en cours puis validé

- Blanchiment : on note l'argent sale donné et le taux rendu (%) ; l'argent propre se calcule et
  s'affiche tout seul ([ADR 0029](decisions/0029-pending-laundering.md)).
- Sans « Déjà reçu », le blanchiment est « En cours » : l'argent sale sort de la caisse, l'argent
  propre n'entre qu'avec « Valider » (et le coût compte alors en sortie).

## 2026-12-22 — Comptabilité en sous-onglets

- Comptabilité découpée en quatre sous-onglets : Résumé (chiffres de la semaine, caisse et
  graphique), Ajouter (entrée ou dépense, avec le droit de gestion), Blanchiment (formulaire et
  liste des blanchiments des 8 dernières semaines) et, tout à droite, Journal (toutes les écritures).

## 2026-12-22 — Événement supprimé : ses messages Discord aussi

- Supprimer un événement de l'agenda efface son annonce et ses rappels sur Discord, dans la minute
  ([ADR 0028](decisions/0028-delete-event-messages.md)). Le bot rend au site les messages qu'il
  poste (`POST /api/bot/notices/posted`) ; le site les retient (table `EventMessage`) et lui
  demande de les effacer (`deletions` dans `POST /api/bot/notices`). Ne vaut que pour les messages
  postés après la mise à jour.

## 2026-12-22 — Pochons, case « Répéter chaque semaine »

- Stock de drogue : la cocaïne et la Mexicana ont un pochon zippé (fermeture rouge, poudre ou
  feuille dedans) ; logos plus grands.
- Agenda : le texte d'explication au-dessus du formulaire est retiré.
- Agenda : seule la case et son texte cochent « Répéter chaque semaine » (avant, un clic dans le
  vide à droite la cochait sans qu'on le voie).

## 2026-12-22 — Transac : on vend ou on récupère, quotas dans Réglages

- Transac : choix « On vend » (la drogue part, l'argent rentre) ou « On récupère » (la drogue
  rentre, l'argent part, noté en sortie dans la comptabilité). Les questions et le récapitulatif
  suivent ce choix.
- Quotas par grade : déplacés de La semaine vers Réglages, onglet « Quotas » (même droit qu'avant).

## 2026-12-22 — Mes actions : un seul cadre et le stock de drogue

- Mes actions : les deux chiffres de la semaine et « Qu'est-ce que tu as fait ? » dans un seul cadre.
- La liste « Ma semaine / Le reste de la famille » laisse place au stock de drogue restant (tous
  entrepôts, ce qui reste d'abord), avec un petit logo selon la drogue ; visible avec « Voir le
  stock ».
- La liste des actions de la semaine, avec « Supprimer », passe dans Mon espace (et la fiche de
  chaque membre).

## 2026-12-22 — Photos : petite fenêtre d'ajout, aperçu de la photo de profil

- Photos : le grand cadre « Ajouter des photos » devient un bouton dans l'en-tête de la banque. Il
  ouvre une petite fenêtre où l'on colle une image (Ctrl+V), la glisse ou choisit des fichiers ;
  les photos s'affichent en vignettes (retirables) avant l'envoi, avec le filtre de la galerie.
- Fenêtre d'ajout : plusieurs images collées d'un coup (fichiers copiés ensemble dans l'Explorateur),
  jusqu'à 20 photos par fournée (20 Mo chacune) envoyées une par une avec l'avancement ; en cas
  d'échec, celles déjà parties restent et le reste peut être renvoyé.
- Photos, onglet Traversée : le texte d'explication en haut est retiré.
- Profil : la photo choisie s'affiche aussitôt à la place de l'actuelle, avant « Changer la photo ».
- Fiche d'un membre : le bouton « Noter pour … » n'est plus dans un paragraphe (erreur d'hydratation).

## 2026-12-22 — Revue de qualité (groupes, contrats, noter pour)

Même comportement, code plus simple :

- Un seul `plainName` (sans accents, majuscules ni espaces en trop) pour les membres, les objets,
  les groupes, les zones et les noms de connexion ; le module des groupes n'a plus de conversion de type.
- Contrats garage et drogue : leurs champs communs (membre, montant, dates, statut, notes) sont lus et
  contrôlés une seule fois ; les trois onglets partagent les mêmes morceaux de fiche.
- Transac : le groupe et l'action s'enregistrent dans la même transaction (plus de groupe créé pour
  une action refusée).
- Mes actions et Braquages : « Je note pour » préparé par une seule fonction, avec une seule lecture
  des membres.

## 2026-12-22 — Groupes, zones et contrats drogue

- Contrats : trois onglets, Garage (inchangé), Drogue et Groupes
  ([ADR 0027](decisions/0027-crews-zones-drug-contracts.md)).
- Contrat drogue : groupe, zone louée, prix par semaine ou au total, dates, membre qui suit, statut,
  notes. Groupes et zones déjà connus proposés en boutons pendant la frappe ; un nouveau nom
  s'enregistre tout seul, pour tout le monde.
- Transac : « Avec quel groupe ? » obligatoire, avec les groupes connus (les plus utilisés d'abord).
- Groupes : une fiche par groupe (zones louées, transacs, argent, dernière transac) et la liste des
  zones. Ceux qui gèrent les contrats peuvent renommer, fusionner un doublon (tout suit) ou supprimer
  un nom inutilisé.

## 2026-12-22 — Noter pour un membre

- Propriétaires : « Je note pour… » en haut de Mes actions et de Braquages, et un bouton « Noter
  pour … » sur chaque membre. Le choix reste actif (12 h) : toutes les actions notées ensuite
  comptent pour ce membre, sa semaine est affichée, un bandeau doré le rappelle et « Revenir à moi »
  l'arrête ([ADR 0026](decisions/0026-owner-notes-for-members.md)).
- Liste des actions : au nom du membre qui l'a faite (plus celui qui l'a saisie).
- Montant d'une action : les chiffres du clavier (rangée du haut ou pavé numérique) remplissent
  le pavé à l'écran ; Retour arrière efface, Entrée continue.
- Catalogue : changer la catégorie d'un objet ne referme plus sa fiche ; elle suit l'objet dans
  sa nouvelle catégorie et reste à l'écran (vaut pour toutes les fiches « Modifier »).
- Objets inconnus lus dans un registre : rangés tout seuls d'après leur nom (comme les objets du même
  début déjà rangés, sinon par mot-clé), avant la catégorie du coffre ; bouton « Ranger
  automatiquement » dans Divers pour ceux déjà là ([ADR 0014](decisions/0014-warehouses-from-discord.md)).
- Noms sans accents : un registre qui écrit « Heroine » retrouve « Héroïne » (objets et membres),
  et la recherche d'objet de « Noter une action » ignore accents et majuscules (« hero » trouve
  « Héroïne »).

## 2026-12-18 — Barre latérale repliable

- Écran étroit (tablette, téléphone, fenêtre réduite) : la barre latérale reste sur le côté,
  repliée sur ses icônes, au lieu de devenir un bandeau en haut ; un bouton la déplie par-dessus
  la page. Elle se replie en changeant d'onglet, avec Échap ou en touchant la page. Grand écran :
  inchangé.
- Pistes néon de la barre : elles s'effacent pendant qu'elle se déplie ou se replie, puis
  repoussent petit à petit à la nouvelle taille (plus de pistes étirées ni de saut) ; date de l'horloge masquée sur
  téléphone (l'heure reste), pour que rien ne dépasse.

## 2026-12-18 — Mises à jour en direct

- Ce qu'un membre fait (stock, agenda, compta, membres…) ou ce que le bot enregistre apparaît tout
  seul chez les autres en 5 s au plus, sans recharger la page ; un texte en cours de saisie reste en
  place ([ADR 0025](decisions/0025-light-live-updates.md)).
- Léger : chaque page demande un simple numéro toutes les 5 s (`GET /api/live`, sans lire la
  base), et rien quand l'onglet est caché. `changed()` (`server/live.ts`) remplace `revalidatePath`.

## 2026-12-18 — Nouveau serveur, transitions plus fluides

- Redéploiement complet sur un nouveau VPS Coolify (l'ancien a été perdu) et restauration de la
  sauvegarde du 2026-12-13 ; marche à suivre notée dans `infrastructure/coolify/README.md`.
- Changement d'onglet : le squelette de chargement s'affiche dès le clic, au lieu de laisser l'écran
  vide pendant 0,2 s entre l'ancienne page et la nouvelle.
- Pistes néon : elles remplissent un emplacement rendu avec chaque cadre (`TraceSlot`) au lieu
  d'ajouter un élément à la page. Ajouté avant que React ait activé la page, cet élément cassait son
  hydratation : React jetait la page et la refaisait d'un coup au premier chargement.
- Photo de fond de la gestion à la taille de l'écran (rognée sur les bords au besoin), sans la copie
  floue des bords ([ADR 0020](decisions/0020-photo-bank.md)).

## 2026-12-16 — Gestion plus réactive

- Changement d'onglet : deux cadres vides qui scintillent s'affichent dès le clic si la page met
  plus de 0,2 s à arriver (`gestion/(espace)/loading.tsx`), au lieu d'un écran qui ne bouge pas.
- Suppressions immédiates : la ligne disparaît dès le clic, sans attendre le serveur, et revient
  seule si la suppression échoue (`Removable` / `RemoveButton`, avec `useOptimistic`). Pour les
  actions, l'agenda, la compta, les contrats, les mouvements, le catalogue, les coffres, les
  avertissements, les membres et les anciens comptes.

## 2026-12-16 — Revue de qualité du code

Sans changement visible, sauf la bordure des panneaux dépliants, désormais la même partout.

- Actions de la gestion rangées par domaine : `auth-actions`, `account-actions`, `grade-actions`
  (quotas compris), `member-actions` ; l'ancien `actions.ts` fourre-tout et `quota-actions.ts`
  disparaissent. Tous lisent les formulaires avec `server/form-data` ; `FormState` a son module ; la
  règle « on ne retire pas le dernier propriétaire » est écrite une fois (`isProtectedOwner`).
- `@carter-family/database` exporte les types `Database`, `Transaction`, `Item` et `Warehouse` au
  lieu de 13 alias recopiés.
- Préfixe `NEXT_PUBLIC_BASE_PATH` retiré (jamais défini, reste de l'époque GitHub Pages) ; une seule
  fonction `imageUrl` pour les images en base.
- Routes du bot : une enveloppe commune `handleBotRequest` (vérification, erreur 503). Client API du
  bot : une seule fonction d'envoi vérifie chaque réponse ; sonde `--check-api` de la phase 02 et
  appels santé/disponibilité inutilisés retirés.
- Stock : `readStock` donne la quantité d'un objet dans un coffre et son total ; la page Stock
  (827 lignes) est découpée en une vue par fichier, et les mouvements et membres ne sont lus que par
  les vues qui les montrent.
- `FoldPanel` remplace quatre copies du panneau en verre dépliant (Conseil, Contrats, Membres,
  coffres).
- `pnpm typecheck` ne plante plus au hasard : le paquet base attend sa propre génération Prisma au
  lieu de la lancer deux fois en parallèle. Variables `NEXTAUTH_*`, `BOT_SERVICE_CREDENTIAL` et
  `HOST` retirées de `turbo.json`.

## 2026-12-16 — Tri du site et du bot

- Supprimés car jamais utilisés : le composant `SplitText` et les paquets `gsap` / `@gsap/react`
  ([ADR 0009](decisions/0009-gsap.md) retirée), le doublon `utils/Intro.ts` (même contenu que
  `introMemory.ts`), les 16 captures `public/images/carter/a01…a16.webp` (1,7 Mo), les règles CSS
  `.pf-cross` et `.pf-meta--bl` de l'introduction.
- Exports retirés là où rien d'autre ne s'en sert (site et bot) : leur portée est maintenant locale.

## 2026-12-15 — Avertissement signalé sur Discord, anciennes versions retirées

- Un avertissement donné dans la gestion est posté par le bot dans le salon perso du membre (trouvé
  dans la « Catégorie des salons perso »), sinon en message privé, avec mention
  ([ADR 0024](decisions/0024-warning-notices.md)). Texte modifiable dans Réglages → « Messages
  Discord » (`{membre}`, `{raison}`, `{par}`, `{date}`, `{total}`). Site et bot à redéployer ensemble.
- Retirés car plus utilisés : anciennes images de la gestion (bureau, conseil, hall, coffre, filet,
  barre latérale), `managementBanners`, `brandArt`, `surfaceClass` et le composant `TreeNav`.

## 2026-12-15 — Bilan du dimanche

- Le bot poste chaque dimanche (21 h par défaut) le bilan de la semaine dans le salon des annonces :
  gains, actions, braquages, bénéfice de la compta, podium, quotas, stock à refaire
  ([ADR 0023](decisions/0023-sunday-report.md)). Rattrapé dans les 12 h s'il a été manqué.
- Réglages → « Messages Discord » (ex-« Messages de l'agenda ») : bloc Bilan avec ses mots à
  insérer, son heure d'envoi et son aperçu ; mots à insérer propres à chaque message.
- Route unique `POST /api/bot/notices` (remplace `/api/bot/agenda`) : le site écrit et adresse
  chaque message, le bot poste. Site et bot à redéployer ensemble.

## 2026-12-15 — Messages de l'agenda modifiables, Réglages rangés

- Réglages en trois onglets : **Discord** (cadres Accès au site, Agenda, Salons ; rôles choisis
  dans la liste des rôles du serveur quand le bot l'a envoyée), **Messages de l'agenda** et
  **Sauvegarde** (propriétaires). Chaque onglet enregistre seulement ses propres réglages.
- Messages de l'agenda : titre et texte de l'annonce et du rappel, mots à insérer d'un clic
  (`{titre}`, `{date}`, `{heure}`, `{dans}`, `{description}`, `{createur}`, `{semaine}`), couleur de
  la barre, aperçu fidèle au rendu Discord, retour au format d'origine.
- Le site écrit désormais le message et le remet tout prêt au bot (contrat `agendaNotice.embed`) :
  le bot et le site doivent être redéployés ensemble.

## 2026-12-15 — Calendrier en français, cadres plus transparents

- Dates de la gestion (agenda, compta, stock, contrats, membres) : calendrier maison en français,
  lundi en premier, heures sur 24 h et minutes de 5 en 5, aux couleurs de la gestion, à la place
  du calendrier du navigateur (anglais, AM/PM).
- Agenda : « Toute la famille » choisi par défaut quand le grade le permet.
- Cadres en verre plus clairs : flou réduit (2 px au lieu de 5), voile et vignettage allégés, la
  photo du fond se voit à travers ; reflets et arête du verre gardés.

## 2026-12-15 — Agenda sur Discord

- Le bot annonce chaque nouvel événement famille dans le salon de l'agenda (rôle famille mentionné),
  puis le rappelle au délai choisi ; un événement perso est rappelé en message privé au créateur.
  Événements hebdomadaires rappelés chaque semaine ([ADR 0022](decisions/0022-agenda-notices.md)).
- Réglages : nouveau « Salon de l'agenda » (à défaut, le salon des annonces est utilisé).
- Route `POST /api/bot/agenda` (clé de service), migration `agenda_notices`.

## 2026-12-15 — Recompter un coffre

- Stock, « Par coffre » : « Recompter ce coffre » liste les objets du coffre (et ceux de sa
  catégorie) avec le stock calculé ; on saisit ce qui est vraiment présent, l'écart devient une
  correction. Trois lignes « nouvel objet » ajoutent au catalogue une drogue ou un objet inconnu,
  dans la catégorie du coffre (nom retrouvé sans tenir compte de la casse, pas de doublon).

## 2026-12-15 — Pistes allégées

- Barre latérale : mêmes pistes libres qu'avant (troncs, branches, rameaux), en plus léger : six
  branches par tronc au lieu de neuf, deux rameaux par branche au lieu de trois. Deux essais de pistes
  reliées à chaque onglet ont été écartés.
- Cadres : pistes réduites au minimum, deux troncs au plus par cadre avec deux branches chacun, sans
  rameaux.
- Photo en grand : elle s'ouvre en grandissant depuis sa vignette et s'y referme (façon Apple),
  avec un fond qui s'assombrit en fondu ; simple fondu si les animations sont réduites.

## 2026-12-12 — Photos en grand sur la page

- Gestion : cliquer sur une photo (banque, filtre, traversée, contrat, photo d'un coffre) l'ouvre en
  grand sur la page (`PhotoZoom`, une seule visionneuse montée dans la mise en page) au lieu d'un
  nouvel onglet. Flèches ← → entre les photos de la même liste, Échap, « Fermer » ou clic à côté
  pour revenir ; Ctrl/⌘-clic ouvre toujours un nouvel onglet.

## 2026-12-12 — Photos de la traversée au choix

- Onglet Photos → « Traversée » : on choisit les photos du tunnel d'entrée de la vitrine, depuis le
  PC ou en les cochant dans la banque, et « Retirer de la traversée » les en sort. Une photo garde
  son filtre de galerie.
- La traversée tire au hasard parmi les photos choisies (12 au plus), et dans toute la banque tant
  qu'aucune ne l'est. Nouvelle colonne `SitePhoto.inTunnel` (migration `20261212160000_photo_tunnel`,
  appliquée au démarrage du site) ; ADR 0020 complétée.
- Les vues d'un filtre et de la traversée partagent un même composant (`PhotoSet`).

## 2026-12-12 — Formulaires plus compacts

- Un formulaire à un seul champ met son bouton à côté du champ (option `inline` d'`ActionForm`) :
  ajout de photos, nouveau filtre, renommer un filtre, photo du Profil, motif d'avertissement (une
  ligne qui grandit avec le texte).
- Onglet d'un filtre de photos : « Ajouter dans … » tient sur une ligne, « Choisir dans la banque »
  est replié par défaut, et la droite du cadre reste libre pour les pistes néon.
- Un seul style de bouton « Choisir un fichier » (`fileInputClass`) pour Photos, Profil, Contrats
  et Stock, au lieu d'un pavé gris presque invisible.
- Onglets de page (`SubNav`) : quand ils remplissent la ligne, la date et l'heure passent au-dessus
  au lieu de couper le dernier onglet (« Catalogue » du Stock).

## 2026-12-12 — Photos rangées par filtre

- Onglet Photos : sous « La banque », une ligne de filtres (Toutes, Souvenirs, Événements,
  Véhicules, Moments marquants…) ouvre les photos d'un filtre.
- Dans un filtre, on ajoute des photos depuis le PC (elles prennent directement ce filtre) ou on
  coche des photos de la banque pour les y ranger ; « Retirer du filtre » les garde dans la banque.
  Une photo n'a toujours qu'un filtre : prise dans un autre, elle le quitte.

## 2026-12-12 — Pistes de la barre latérale sur les écrans bas

- Sur un écran de 800 px de haut ou moins (1366 × 768, 1280 × 720), le menu de la barre latérale
  défile : il comptait alors comme un obstacle entier et la barre perdait toutes ses pistes. Une
  zone qui ne défile qu'en hauteur ne bloque plus que la colonne de son contenu.
- Un tronc doit couvrir 32 px dans les deux sens (sortie par le bord comprise) au lieu de 48.
- Cadre « Profil » de Mon espace encore vide : toutes les cibles tombaient sur une ligne libre sous
  le titre, que rien ne relie à la place utile en bas. Un cadre resté sans piste refait maintenant
  ses pistes avec des cibles atteignables depuis leur départ ; les cadres qui en avaient déjà
  (Accueil compris) ne changent pas.

## 2026-12-12 — Pistes néon : retour à la richesse d'origine, avec une logique

- Quantité de pistes revenue à peu près à celle d'origine (réduite de 20 %), calculée sur la
  surface du cadre et non plus sur sa seule place libre : les cadres chargés ne sont plus vidés.
- Une seule logique : chaque tronc entre par un bord du cadre, à angle droit, puis se ramifie
  autour du contenu. La barre de titre (au-dessus du trait d'en-tête) se traverse tout droit, de
  haut en bas : plus de pistes entassées à côté des titres.
- Pistes à 12 px du bord au lieu de 16 : elles restent entières dans les coins arrondis et peuvent
  de nouveau longer le bord. Marge autour du texte et poches minimales revenues à l'origine.
- Élagage limité aux vrais nœuds (un voisinage deux fois plus chargé que la moyenne).

## 2026-12-12 — Pistes néon harmonisées

- Même densité de pistes dans tous les cadres : la longueur tracée suit la place libre du cadre.
  Un cadre presque vide n'est plus saturé, les rameaux en trop sont élagués là où c'est le plus
  serré.
- Un cadre dont les troncs habituels sont bloqués par le contenu en reçoit d'autres, partis de la
  place réellement libre, au lieu de rester vide.
- Plus de barres droites isolées : un tronc doit tourner franchement, et les couloirs de moins de
  56 px (entre un titre et sa séparation, à côté d'un bouton) restent vides.
- Les cadres remplis par un tableau, un graphique ou un formulaire restent sans piste. Barre
  latérale inchangée.

## 2026-12-12 — Pistes néon mieux calées

- Dans les cadres, les pistes ne longent plus le bord : collées à la bordure, l'arrondi des coins
  les coupait. Un tronc qui part du bord y entre tout droit, comme une piste sortant d'un connecteur.
- Les traits de séparation (sous les titres, entre les lignes, entre les chiffres) se croisent
  bien droit et ne sont plus longés.
- Marge un peu plus large autour du texte, et plus de pistes qui font un grand détour (boucles,
  tour complet d'une liste) : une piste va droit à sa cible. Un cadre rempli par un tableau n'a
  plus de piste plutôt qu'une piste coincée au bord.
- Barre latérale inchangée.

## 2026-12-12 — Mon espace sans en-tête

- Mon espace : le cadre du haut (nom, grade, statut, date d'arrivée) est retiré ; la date et l'heure
  passent dans la barre du cadre « Profil ». La fiche d'un autre membre garde son en-tête avec son
  nom.

## 2026-12-12 — Passage sur téléphone

Toutes les pages de la gestion relues en 390 px sur la version en ligne.

- Correction : sur téléphone, la fenêtre « Noter une action » (Mes actions, Braquages) restait
  visible sous la liste, en double, et se plaçait mal à l'ouverture. Un cadre en verre (flou
  d'arrière-plan) servait de repère à cette fenêtre au lieu de l'écran : elle est maintenant posée
  directement dans la page.
- Comptabilité : le graphique des 8 semaines débordait de l'écran ; dates et montants en version
  courte sur téléphone (« 07/12 », « 178,5 k $ »), et les pistes néon le contournent.
- Conseil : le nom d'un grade ajouté à la main disparaissait sous le bouton « Renommer » ; le
  nombre de membres et les boutons passent sur une deuxième ligne.
- Liens « Détails », « Ajouter » et « Modifier » : zone touchable agrandie, sans changer leur place.

## 2026-12-12 — Sauvegarde chaque jour à 7 h

- La sauvegarde automatique part chaque jour entre 7 h et 8 h (heure de Paris) au lieu d'une fois
  par semaine ; une sauvegarde manquée part toujours au redémarrage du site.
- Première sauvegarde en ligne arrivée dans le dépôt privé (vérifiée sur GitHub).

## 2026-12-12 — Sauvegarde automatique

- Chaque semaine, le site envoie toutes les données dans un dépôt GitHub privé à part
  ([ADR 0021](decisions/0021-backup-to-github.md)) : un fichier par sauvegarde, les images une seule
  fois. Une sauvegarde manquée (site arrêté) part au redémarrage.
- Réglages (propriétaires) : dépôt, date de la dernière sauvegarde, dernier échec et bouton
  « Sauvegarder maintenant ».
- `pnpm db:backup <dossier>` et `pnpm db:restore <dossier>` : sauvegarde sur le disque et
  restauration dans une base neuve, vérifiées en local (sauvegarde, restauration, nouvelle sauvegarde
  identique : 21 tables, 46 images).
- Nouvelles variables du site : `BACKUP_GITHUB_REPO`, `BACKUP_GITHUB_TOKEN`.

## 2026-12-12 — Pistes néon qui poussent

- À l'arrivée d'une page, les pistes se dessinent en moins d'une seconde : les troncs d'abord, puis
  chaque branche depuis son point d'attache, puis les rameaux ; les impulsions viennent ensuite.
- Un recalcul pendant la pousse la poursuit au lieu de la relancer ; après, les pistes changent
  sans animation (avant, elles refaisaient un fondu à chaque recalcul).
- Sans animation si le système les désactive.

## 2026-12-12 — Photo du fond sans à-coup

- Correction : une photo montrée pour la première fois apparaissait d'un coup (son calque, tout
  neuf, n'avait pas de point de départ pour le fondu). Elle part maintenant de l'invisible.
- La photo de la page suivante est choisie et préparée d'avance : le fondu commence dès le
  changement de page (0,1 à 0,2 s) au lieu d'attendre le téléchargement (jusqu'à 1,6 s).
- Le tirage évite aussi la photo d'avant (encore pleine sous l'actuelle, elle repassait devant
  d'un coup).

## 2026-12-12 — Changement de catégorie sans rechargement

- Correction : les onglets de catégorie (Stock, Armes, Photos, La semaine, Mes actions), les types
  d'armes et les coffres rechargeaient toute la page (décor, photo et pistes repartaient de zéro).
  Ils changent maintenant la vue sur place, avec le même fondu qu'entre deux onglets.
- Au changement de catégorie, la barre d'onglets et l'horloge restent en place (elles ne
  clignotent plus) ; seule la vue en dessous fait le fondu.
- Pistes néon : un tableau est contourné en entier (plus de piste entre ses colonnes).

## 2026-12-12 — Horloge dans les cadres, transitions plus douces

- L'heure n'a plus de cadre à elle : elle se range à droite de la barre du haut du premier cadre de
  l'onglet (titre, menu, chiffres ou onglets).
- Correction : au changement de page, les pistes néon traversaient le texte (le contenu en plein
  fondu était pris pour absent), puis se recalaient. Elles contournent le texte dès le départ et
  apparaissent en fondu.
- Environ 20 % de pistes en moins dans les cadres ; la barre latérale ne change pas.
- Photo du fond : la nouvelle se fond par-dessus l'ancienne, sans creux sombre au milieu.
- Barre de défilement du menu latéral masquée (le menu défile toujours).

## 2026-12-12 — Cadres en verre, en-têtes allégés

- Cadres de la gestion en verre clair : la photo du fond reste reconnaissable derrière (flou
  léger), reflet en haut à gauche, arête lumineuse en haut, ombre douce sous le texte. Le grain posé
  sur la photo est retiré.
- Correction : le flou des cadres n'avait jamais marché sur Chrome (la règle standard disparaissait
  à la compilation du CSS, et le fondu entre onglets bloquait le flou). Au changement d'onglet, les
  cadres arrivent tout de suite avec leur verre ; seul leur contenu fait le fondu.
- En-tête des onglets : le bandeau avec la phrase d'aide est remplacé par un petit cadre avec la
  date et l'heure (l'accueil et la fiche membre gardent leur en-tête).
- « Mes actions » et « Braquages » : le choix de l'action et la liste de la semaine sont dans des
  cadres.
- Pistes néon : tracées dès l'arrivée de la page (55 à 120 ms en local au lieu de 0,3 à 0,7 s).

## 2026-12-12 — Pistes néon « Tron » dans la gestion

- Dans chaque cadre de la gestion, la barre latérale et la carte de connexion : pistes lumineuses
  dorées façon circuit imprimé (lignes droites, coins à 45°). Trois troncs traversent le cadre et se
  divisent en branches et en rameaux plus fins ; des éclats de lumière y circulent (coupés si le
  système demande moins d'animations).
- Les pistes contournent toujours le texte, les boutons, les images et les zones qui défilent
  (tableaux) : rien n'est jamais caché. Elles se recalculent seulement quand un cadre change.
- Le contour et les coins de visée des cadres sont retirés. Cadran de la semaine plus lumineux, au
  style « Tron » (cœur blanc chaud, halo orangé, étincelle sur l'arc).

## 2026-12-12 — Changement d'onglet plus doux

- Gestion : chaque onglet arrive en fondu (0,6 s, léger glissement) au lieu de remplacer la page d'un
  coup. La photo de fond est chargée avant son fondu, elle ne surgit plus en fin de chargement.

## 2026-12-12 — Banque de photos du site

- Nouvel onglet « Photos » dans la gestion (droit « Gérer les photos du site », les propriétaires
  l'ont toujours) : ajout de photos (12 photos et 25 Mo par envoi), filtre de chaque photo,
  suppression, bouton « Importer les photos de départ ». Photos recompressées en WebP sur le serveur.
- Filtres de la galerie réglables : ajouter, renommer, ordonner, supprimer. Les quatre filtres
  d'origine sont créés par la migration.
- Portraits de « La famille » : ajouter, modifier (nom, rôle, photo), ordonner, supprimer.
- Vitrine : chaque emplacement photo (entrée, accueil, histoire, valeurs, héritage, activités) prend
  une photo au hasard de la banque à chaque visite ; la galerie montre la banque avec ses filtres.
  Banque vide ou base injoignable : les captures d'origine.
- Gestion : fond en photo de la banque, tirée au hasard à chaque page (jamais deux fois de suite),
  en couleur, montrée en entier avec une copie floue sur les bords, fondu de 1,2 s. Le marbre est
  retiré. Banque vide : sept photos de la famille livrées avec le site.
- `/api/images/[id]` : images de la banque et des portraits publiques ; les autres restent réservées
  aux comptes connectés ([ADR 0020](decisions/0020-photo-bank.md)).

## 2026-12-11 — Écrans 2K et 4K

- Sur les grands écrans, toute l'interface (vitrine et gestion) grandit par paliers : taille de base
  ×1,25 dès 2200 px de large, ×1,5 dès 2800 px, ×1,875 dès 3400 px. Fini le contenu minuscule perdu
  au milieu de l'écran.
- Les largeurs, hauteurs et arrondis écrits en pixels (colonnes, menu latéral, cadres, coins) sont passés
  en `rem` pour suivre cet agrandissement. Rien ne change en dessous de 2200 px.

## 2026-12-11 — Plus de « RP » à l'écran, blason dans la carte de connexion

- Le site et la gestion ne parlent plus de « RP » ni de « personnage » : « Nom et prénom », « membre »,
  « Numéro d’identité » (au lieu d'« Identifiant en jeu »). Message de « Mon espace » sans fiche mis à jour.
- Connexion : le blason Carter Family est dans la carte de verre, au-dessus du titre.

## 2026-12-11 — Journaux du bot plus parlants

Quand le site refuse une demande du bot, le journal donne aussi le code HTTP (`status`).

## 2026-12-11 — Le bot coupe l'accès

- Le bot envoie au site tous les membres du serveur et leurs rôles, au démarrage puis à chaque
  arrivée, départ ou changement de rôles. Le grade suit le rôle le plus haut sans attendre la
  connexion suivante.
- Un joueur qui perd le rôle d'accès ou quitte le serveur est déconnecté aussitôt et ne peut plus
  entrer (Discord ou mot de passe) ; il retrouve l'accès avec le rôle. Jamais pour un propriétaire.
  « Accès retiré » s'affiche sur sa ligne dans Membres ([ADR 0019](decisions/0019-bot-cuts-access.md),
  migration `20261211150000_account_access_revoked`).
- Bot : intent « Server Members » requis.

## 2026-12-11 — Nouvelle page de connexion

Blason doré « Carter Family » sur le marbre, carte de verre, bouton Discord avec son logo ; le nom et le
mot de passe sont dans un bloc repliable « Avec un mot de passe ». Même présentation pour le changement de
mot de passe. Le nom écrit de la gestion devient « Carter family » (au lieu de « famiglia »).

## 2026-12-11 — Connexion Discord activée en ligne

Variables Discord ajoutées au site sur Coolify ; connexion testée par l'utilisateur. Le token du bot
n'est plus dans les variables du site.

## 2026-12-11 — Connexion par Discord

- Bouton « Se connecter avec Discord » sur la page de connexion : il faut être sur le serveur et avoir
  le rôle d'accès (propriétaires compris). Le membre est retrouvé par son ID Discord, sinon créé avec
  son compte (nom RP = surnom sur le serveur). Son grade devient celui de son rôle Discord le plus haut
  relié à un grade, à chaque connexion ; un grade donné à la main sans rôle relié est gardé.
- La connexion nom RP + mot de passe reste. `next-auth`, jamais branché, est retiré : OAuth2 écrit
  directement ([ADR 0018](decisions/0018-discord-login.md), remplace l'ADR 0002).
- Nouvelles variables du site : `SITE_URL`, `DISCORD_CLIENT_ID`, `DISCORD_CLIENT_SECRET`,
  `DISCORD_GUILD_ID`, `DISCORD_ACCESS_ROLE_ID` ; `NEXTAUTH_*` ne servent plus.

## 2026-12-11 — « Modifier » se referme après l'enregistrement

Dans Membres, enregistrer la fiche ou l'ID Discord referme le bloc « Modifier » (pas la création d'un
compte ni un nouveau mot de passe, pour laisser le mot de passe provisoire affiché).

## 2026-12-11 — ID Discord des membres

Chaque membre peut recevoir son ID Discord (« Accès à la gestion », droit Comptes ; sur un propriétaire,
seulement par un propriétaire), en préparation de la connexion par Discord. Migration
`20261211100000_member_discord_user`.

## 2026-12-11 — Plus de « Rattacher »

Les anciens comptes sans personnage ne se rattachent plus : ils sont seulement listés pour être supprimés.

## 2026-12-11 — Connexion avec le nom RP, plusieurs propriétaires

- On se connecte avec son nom RP (majuscules, accents et espaces en trop ignorés). Le compte naît avec
  le membre, mot de passe provisoire affiché une fois ; renommer le membre renomme sa connexion.
- Plus d'identifiant à choisir ni de compte à relier ; les membres d'avant reçoivent leur compte d'un
  clic. Les anciens comptes sans personnage sont listés à part, à rattacher ou supprimer.
- Un propriétaire peut rendre un autre membre propriétaire ; il en reste toujours au moins un
  ([ADR 0017](decisions/0017-login-with-rp-name.md)).

## 2026-12-11 — Récap perso retiré du plan

Le récap perso quotidien envoyé par le bot est retiré du plan, à la demande de l'utilisateur.

## 2026-12-10 — Membres et comptes réunis

- Un seul onglet Membres : chaque ligne montre le compte du membre (identifiant, nouveau mot de passe)
  ou permet de lui en créer un ; un membre peut être créé directement avec son identifiant. Les comptes
  sans personnage sont listés à part pour être reliés. L'onglet Comptes disparaît.
- Le grade est porté par le membre et donne les droits de son compte (migration
  `20261210210000_grade_on_member`, [ADR 0016](decisions/0016-one-member-one-account.md)). Le
  Conseil compte les membres par grade.

## 2026-12-10 — Menus déroulants et en-têtes allégés

- Listes déroulantes de la gestion : menu en verre fumé, bord doré, ligne survolée teintée d'or, choix
  actuel en or avec une coche, flèche qui pivote ; ouverture en fondu (Chrome et Edge récents, menu du
  système aux couleurs de la gestion ailleurs). Les blocs repliables s'ouvrent en douceur.
- Plus de grand titre en haut des pages (le menu dit déjà où l'on est) : la phrase d'aide et l'horloge
  restent, le titre reste lisible par les lecteurs d'écran. L'accueil et la fiche d'un autre membre
  gardent leur titre.

## 2026-12-10 — Revue de qualité appliquée, Conseil et Armes

- Conseil : la colonne des droits et l'en-tête sont en verre fumé au lieu de blocs noirs, ligne
  survolée teintée d'or avec un trait doré. Armes : bandeaux des modèles teintés d'or, translucides.
- Chargement « piratage » : déclenché par un cookie posé à la connexion et effacé à la fin ; plus de
  script dans la page, de `sessionStorage` ni de réarmement sur la page de connexion.
- Armes : un mouvement de registre plus ancien que le dernier appliqué ne déplace plus l'arme
  (`Weapon.movedAt`, migration) ; le mouvement et l'arme sont enregistrés ensemble.
- Bot : une seule file pour les registres (direct et rattrapage), une seule mécanique d'envoi pour
  les rôles et les salons, lectures Discord sorties du point d'entrée.
- Feuille de style découpée (`styles/gestion.css`, `styles/intro.css`) ; règles de nommage des salons
  dans `server/warehouse-channels.ts` ; création du propriétaire et suppression d'un contrat atomiques.

## 2026-12-10 — Identifiants avec espaces

Les identifiants des comptes acceptent les espaces (« mr carter »), en minuscules, espaces en trop
retirés ; une seule règle partagée par la connexion, la création de compte et le compte propriétaire.

## 2026-12-10 — Survol des lignes

Dans toute la gestion (tableaux, listes repliables, armes), la ligne survolée n'est plus une bande
grise opaque : teinte dorée translucide sur le fond marbre, trait d'or à gauche dans les tableaux, et
première colonne décollée du bord.

## 2026-12-10 — Bot en ligne, registres rattrapés

- Le bot est connecté au serveur Discord de la famille (déployé sur Coolify, adresse interne du site).
- À chaque démarrage, il lit dans chaque salon de coffre seulement les messages postés après le dernier
  enregistré par le site (tout le salon pour un nouveau coffre), du plus ancien au plus récent ; un
  message déjà enregistré n'est jamais compté deux fois ([ADR 0014](decisions/0014-warehouses-from-discord.md)).
- Si le site est en panne ou redémarre, le bot garde les lignes de registre et les renvoie toutes les
  30 s, dans l'ordre, jusqu'à son retour ; l'envoi des rôles et des salons est aussi réessayé.

## 2026-12-10 — Gestion plus large, sans vide

Barre latérale élargie (300 px, logo et menu plus grands), contenu jusqu'à 1640 px. Sur grand écran,
les cadres Quotas et Agenda de l'accueil descendent jusqu'en bas de l'écran (défilement dans le cadre),
messages vides centrés avec une icône. Plus de bande noire à droite du fond : la gestion ne réserve
plus la place de la barre de défilement. `baseUrl` retiré du tsconfig du site (déprécié).
Le chargement « piratage » se rejoue à chaque connexion (la page de connexion le réarme).

## 2026-12-10 — Chargement « piratage » à l'entrée de la gestion

À la première entrée de la session : écran de vieille télé brouillé (sans photo), titre décrypté, lignes
de terminal qui se déchiffrent (« OK »), « Accès autorisé » et barre de progression dorée, environ 3 s,
passable d'un clic ou d'une touche. Remplace les bandes de cinéma ; rien si l'appareil demande moins
d'animations.

## 2026-12-10 — Coffres tenus à jour depuis Discord

- Le bot envoie les salons du serveur à sa connexion et à chaque salon créé, renommé ou supprimé ; chaque
  salon `entrepot-…` devient un coffre (« Entrepôt drogue 01 »), renommé avec son salon tant que le nom
  n'a pas été changé sur le site ([ADR 0014](decisions/0014-warehouses-from-discord.md)).
- Un nouvel objet prend la catégorie du coffre où il apparaît pour la première fois (sinon « Divers »).
- Déploiement : le site met la base à jour tout seul à son démarrage (`prisma migrate deploy`) quand
  `DATABASE_URL` est fournie ([ADR 0015](decisions/0015-migrations-on-start.md)).

## 2026-12-10 — Contrats, catégories de coffres, disposition console

- Nouvel onglet Contrats : contrats garage avec garage, membre qui suit, montant, dates, statut, notes
  et photo ; droits « Voir / Gérer les contrats garage » ([ADR 0013](decisions/0013-warehouse-categories-contracts.md)).
- Stock : chaque coffre a une catégorie (Drogue, Récolte, Labo, Nourriture, Utilitaire…), choisie sur le
  site ou devinée du salon Discord (`entrepot-drogue-01`) ; le stock général est rangé par catégorie ;
  photo par coffre ; seuil min d'alerte réglable objet par objet dans Alertes.
- Accueil : un tableau des quotas de la semaine (en petit) remplace Marchandise et Classement.
- Gestion : disposition de la maquette « Nuit × Console » (barre du haut, dock en bas) ;
  l'ancienne barre latérale reste en réserve. Plus de couleur dans le fond. Le bandeau « En direct »,
  essayé un temps, est retiré.
- Photos (contrats, coffres, profils) : jusqu'à 10 Mo ; la limite des envois du site passe à 11 Mo.
- Accueil plus bas : tout tient dans l'écran sans défiler (dock comme barre latérale) ; le tableau des
  quotas et l'agenda défilent dans leur cadre, en-tête du tableau figé.
- Essai : fond de la gestion en marbre noir veiné d'or avec le monogramme (`fond-marbre.webp`), à la
  place de la photo du site.

## 2026-12-10 — DA « Nuit × Console » sur la gestion

Nouvelle DA noir, chrome et or ([ADR 0012](decisions/0012-chrome-gold-night.md)), même disposition et mêmes
pages : photo du site en fond (noir et blanc, floutée, qui respire), grain, lueur qui suit la souris,
bandes de cinéma à la première visite, logo doré dans la barre latérale, titres en métal chrome (italique
en or), onglet actif en or avec un voyant, bouton principal blanc nacré, chiffres et menus déroulants en verre
fumé avec bord doré et coins de visée. Tout s'arrête si l'appareil demande moins d'animations.

Dans la foulée : formes de « Nuit » (panneaux de verre arrondis, barre latérale qui flotte, boutons
ronds), coins de visée sur chaque bloc, horloge dans le cadre en tête de page, et sur l'accueil un cadran doré de la
semaine (actions notées et quotas au centre) à la place du bandeau de chiffres.

## 2026-12-09 — Nouvel ordre du menu

Menu de la gestion : Accueil, (Mon espace), Mes actions, Braquages, La semaine, Agenda, Stock, Armes,
Comptabilité, Membres, Comptes, Conseil, Réglages.

## 2026-12-09 — Check-up : fin des répétitions

- Le Classement est fondu dans La semaine, qui gagne le rang, le choix « Cette semaine / Semaine passée »,
  les quotas en vert ou rouge (« 2 / 5 ») et le réglage des quotas par grade. L'onglet Classement disparaît.
- Accueil : plus de « Bénéfice » ni d'« Argent sale » (déjà en Comptabilité), plus de « Dernières actions »
  (déjà dans Mes actions) ; Marchandise, Classement (lien vers La semaine) et Agenda tiennent sur une ligne.
- Stock : l'onglet Entrepôts rejoint « Par coffre », dans un menu déroulant « Gérer les coffres ».
- Comptabilité : « Blanchiments récents » répétait les écritures ; le propre reçu et le taux s'affichent
  désormais sur la ligne du blanchiment, dans Écritures.
- Armes : le nombre d'armes n'est plus répété sur l'onglet, et un modèle tout au coffre affiche « 14 au
  coffre » au lieu de « 14 · 14 au coffre ».

## 2026-12-09 — Mes actions : une liste, deux onglets

Les colonnes « Ma semaine » et « La famille » répétaient les mêmes lignes. Elles deviennent une seule liste
à deux onglets : « Ma semaine » et « Le reste de la famille », qui ne reprend plus mes propres actions.
Changer d'onglet ramène directement sur la liste.

## 2026-12-09 — Mes actions : chiffres en haut, plus petits

Dans « Mes actions », les chiffres de la semaine (rapporté, actions) passent au-dessus des tuiles. Les
bandeaux de chiffres de toute la gestion sont encore réduits.

## 2026-12-09 — Stock : vue « Alertes »

Le bandeau de chiffres du Stock (alertes urgentes, retraits et dépôts de la semaine, valeur du stock) est
retiré. Une vue « Alertes » liste les objets passés sous leur seuil urgent (reste, seuil, où) ; quand il y en
a, leur nombre s'affiche en rouge sur l'onglet.

## 2026-12-09 — Membres : « Ajouter un membre » repliable

Le formulaire d'ajout de l'onglet Membres est rangé dans un menu déroulant fermé par défaut, comme les rôles
du Conseil : la liste des membres arrive tout de suite.

## 2026-12-09 — Onglet « Braquages »

Les braquages ont leur onglet : on y note un braquage (même parcours qu'avant : lieu, gain, participants,
quatre au plus) et on y voit le récapitulatif de la semaine (nombre et gains par lieu, puis chaque braquage).
La tuile Braquage quitte « Mes actions » et le récapitulatif quitte l'accueil, où l'agenda prend toute la
largeur.

## 2026-12-09 — Droit « Noter une transac » renommé

Dans le Conseil, les droits « Déclarer une activité » et « Déclarer une transac » s'appellent « Noter ses
actions (labo, vente…) » et « Noter une transac ». Décocher « Noter une transac » pour un grade retire la tuile
Transac de « Mes actions », et le serveur refuse ses transacs.

## 2026-12-09 — Accueil : braquages de la famille, chiffres plus discrets

Le graphique « La caisse, huit semaines » quitte l'accueil ; à sa place, le récapitulatif des braquages de la
famille (nombre et gains par lieu, puis chaque braquage), qui quitte l'onglet La semaine. Les bandeaux de
chiffres (accueil, stock, armes, comptabilité…) sont plus petits et moins hauts.

## 2026-12-09 — Actions et braquages au choix, récap des braquages

« Mes actions » : une Action se choisit entre ATM, Go Fast, Cambu et Supérette, un Braquage entre Armurerie,
Fleeca et Bijouterie (au lieu d'une liste d'objets). Un braquage compte quatre participants au plus, celui qui
note compris (contrôlé aussi côté serveur). « Vente PNJ » s'appelle « Vente de drogue ». L'onglet La semaine
ajoute un récapitulatif des braquages : nombre et gains par lieu, puis chaque braquage avec ses participants
et son gain.

## 2026-12-09 — Labo : seulement les branches

« Mes actions » ne propose plus que les objets de la catégorie Labo (les branches) pour un labo, au lieu des
drogues et des matières de récolte.

## 2026-12-09 — Armes rangées par type et par modèle

« Armes à feu » est remplacée par Pistolets, Fusils automatiques et Armes lourdes (le type se choisit dans le
catalogue). L'onglet Armes a trois vues : « Armes », « Récapitulatif » et « Ajouter ». Dans « Armes », les chiffres (armes, au coffre, sorties, sans numéro) tiennent sur une ligne à côté des
onglets ; un
onglet par type affiche son tableau ; les armes y sont regroupées sous leur modèle, une ligne par arme avec
toutes ses informations (numéro, où, sortie par, propriétaire, note), modifiables sur place (« Enregistrer »
apparaît dès qu'un champ change). Modèles classés : mitraillettes en Fusils automatiques, fusils à pompe et
canon scié en Armes lourdes.

## 2026-12-09 — Stock général et stock par coffre

L'onglet Stock a deux vues : « Stock général » (total de chaque objet tous coffres confondus, et dans quels
coffres il se trouve) et « Par coffre » (on choisit un coffre et on voit ce qu'il contient, avec le total en
regard).

## 2026-12-09 — Onglet « La semaine »

« La semaine de chacun » quitte l'accueil pour son propre onglet, juste après « Mes actions », en tableau :
une ligne par membre (grade, quota), une colonne par action (ATM, Go Fast, Supérette, Cambriolage, « Autres »
si une action porte un autre nom), puis Labo, Récolte, Vente de drogue, Braquage et Gains, et une ligne Total
pour toute la famille.

## 2026-12-09 — Gestion sans connexion en local

`GESTION_SANS_CONNEXION=1` dans `apps/website/.env` ouvre la gestion directement avec le compte
propriétaire, sans page de connexion. Sans effet en production.

## 2026-12-09 — Fin des justifications

Plus aucune justification nulle part ([ADR 0010](decisions/0010-self-declared-actions.md)) : le champ
« Règle » des objets (suivi, consommable, à rendre), le compteur « En circulation » du Stock et la section
« Ce qu'il a en main » de l'espace perso disparaissent. La migration `drop_justifications` supprime la
colonne, la table des revues d'écarts et le réglage de tolérance. Les armes restent suivies une à une :
au coffre ou sorties.

## 2026-12-09 — Onglet Armes, catégories et fiches membres

Nouvel onglet « Armes » ([ADR 0011](decisions/0011-weapons-by-serial.md)) : chaque arme (à feu ou blanche)
a son modèle, son numéro de série, son coffre ou la personne qui l'a sortie, et un propriétaire. Un
récapitulatif compte, par modèle, les armes au coffre, sorties et au total. Les registres mettent à jour
l'arme d'après le numéro entre parenthèses (« Poing américain (HRR9HSYBTY) »). Le Stock n'affiche plus
les armes et range son catalogue par catégorie. Catégories renommées et ajoutées : Drogue, Récolte, Labo,
Munitions, Utilitaire, Argent, Armes à feu, Armes blanches. Fiche membre : téléphone et identifiant en jeu.
« Mes actions » ne propose que les objets du type choisi (drogue pour une vente ou une transac, récolte
pour une récolte…). Base locale remplie avec les objets, grades, membres et armes donnés par l'utilisateur.

## 2026-12-09 — Onglet Comptes et conseil réorganisé

Nouvel onglet « Comptes » (droit « Gérer les comptes ») : une ligne par compte avec personnage et grade
réglés ensemble, un seul « Enregistrer », mot de passe et suppression sur la même ligne, création en bas.
L'ancienne redirection de `/gestion/comptes` vers le conseil est retirée. Le conseil des Accès (droit
« Gérer grades et droits ») garde : un menu déroulant « Rôles de la famille — n retenus sur N », les droits
dans un cadre à défilement (noms des grades figés en haut, droits figés à gauche, rangés par thème, colonne
Propriétaire toujours cochée) et la liste des grades avec l'ajout d'un grade.
Données d'exemple retirées de la base locale (membres, objets, entrepôt, rôles Discord de démonstration).

## 2026-12-09 — Mes actions, fin des justifications

Chacun note ses propres actions ([ADR 0010](decisions/0010-self-declared-actions.md)) : l'onglet Activités
devient « Mes actions » : les six types d'action sont posés en tuiles sur la page ; en toucher une ouvre
les écrans suivants (quoi, objets avec quantités à
taper ou à ± , montant au pavé, avec qui, vérification), puis « C'est noté » et « Annuler » quelques secondes.
Le compte qui note est ajouté d'office. Retirés : onglet Justifications, bloc « À justifier » de l'accueil
(remplacé par « Dernières actions »), tolérance des réglages et droit `justifications.manage`. Base inchangée.
Accueil : nouvelle section « La semaine de chacun » (chaque membre, ce qu'il a rapporté, labos, récolte,
drogue vendue, actions, braquages, quota fait ou en retard). Les maquettes locales (`.impeccable`) sont
exclues du lint.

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
