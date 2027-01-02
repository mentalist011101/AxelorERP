# Critique du site vitrine DLEC — tour 8 (après les corrections de la critique 7)

Relecture du 12 décembre 2026, branche `site-web`, commit `54c80d0` (« documentation du tour 7 »).
La grille reste la section 2026-12-10 de `RETOURS.md`, avec `inspiration.md` (section 6) et
`photos-produits.md`. Chaque correction annoncée (M11, M12, M13, m63 à m74) a été **mesurée** sur le
site construit et servi, pas lue dans le code.

**À propos des photos.** Comme au tour 7, les photos des captures sont des images synthétiques
marquées « TEST ». Aucune vraie photo de DLEC n'apparaît dans `captures/tour-8/`.

## Méthode

- **Contrôles du code.** `npm ci` (0 vulnérabilité). `npm run lint` passe sans avertissement. `npm test` affiche `87 cas réussis sur 87` et `6 cas réussis sur 6`. `tsc --noEmit` passe (dans `npm run build`). `npm run photos` : « Terminé sans échec », avec le palier `-480w` des vignettes TikTok.
- **Quatre builds**, servis par le serveur du tour 7 (`crit7/server.mjs` : imite `vercel.json`, gzip, requêtes `Range`, journal des requêtes) :

  | Config. | Contenu | Construction |
  | --- | --- | --- |
  | **1 — publiée** | `boutique.json` commité (vide), aucune photo | `public/{produits,familles,accueil,tiktok}` déplacés le temps du build, puis remis |
  | **2 — photos de test** | photos synthétiques, sans vidéo, `boutique.json` vide | `accueil.mp4` mis de côté le temps du build, puis remis |
  | **3 — complète** | photos, boucle vidéo, boutique factice | `DLEC_BOUTIQUE=…/boutique.test.json npm run build` |
  | 3 bis | idem, base GitHub Pages | `MSYS_NO_PATHCONV=1 VITE_BASE=/AxelorERP/ DLEC_BOUTIQUE=… npm run build`, servi sous `/AxelorERP/` |

- **Outils** (Playwright avec Chrome, axe-core 4.10, Lighthouse 12.3). Nouveaux scripts du tour : `c8-caps`, `c8-checks`, `c8-rest`, `c8-func`, `c8-axe`, `c8-lh.sh`, `c8-obscured`, `c8-anchors`, `c8-target`, `c8-extra`.
  - Captures pleine page aux 5 largeurs (accueil, catalogue, fiche VEL-001, fiche GEM-002 à 390 et 1440, recherche vide, panier rempli), dans les configurations 1, 2 et 3.
  - Relevé de la console, des 4xx et 5xx, des débordements, des textes « undefined » ou « NaN » et des cibles tactiles.
  - Taille réellement téléchargée (`currentSrc`, octets reçus) selon la densité de l'écran.
  - « Réduire les animations » par l'émulation de Playwright (`reducedMotion: 'reduce'`) ; type de connexion simulé sur `Navigator.prototype.connection` (4G, 3G, 2G, slow-2g, `saveData`, API absente).
  - Parcours au clavier, vers l'avant (Tab) et **vers l'arrière (Maj+Tab)**, nouveauté de ce tour.
- **Script du tour 7 corrigé.** `c7-func.mjs` cherchait sur la fiche un lien « Commander directement », qui n'existe pas : le bouton s'appelle « Commander sur WhatsApp ». `c8-func.mjs` cherche ce libellé dans `main`. Il ajoute la suppression d'une ligne du panier, et le cas « sans numéro » de la configuration 1.
- `site_web/app/` n'a pas été modifié. `public/` est remis en place (photos et vidéo présentes), et `dist/` est reconstruit avec la configuration par défaut.

## Notes

| Critère | Note | Justification |
| --- | --- | --- |
| Impact visuel | **8/10** | Le bandeau défilant respire enfin sur téléphone. « Vu sur TikTok » occupe 3 colonnes sans trou, et l'attente du lecteur est habillée. Restent la 5ᵉ carte de « Notre sélection », coupée net en plein vide à 1440 px (m77), et les liens TikTok en escalier (m76). |
| Cohérence de la charte | **9/10** | Le bouton du bandeau reprend la forme du bouton de la vidéo : rond de 44 px, pictogramme. Le double anneau de focus est encre et blanc, et la terre cuite reste réservée aux actions. Aucune couleur nouvelle hors des jetons. |
| Ergonomie mobile | **8/10** | Le bouton couvre 11 à 12 % du bandeau, contre 43 à 46 % au tour 7. La vignette TikTok est servie en 480w, et le cadre reste en 4:3 à toutes les largeurs. Rien ne déborde. Défauts restants : le délai « 24 à 48 h » coupé en deux (m78), et les flèches de rangée isolées sur leur propre ligne (m79). |
| Parcours de commande | **9/10** | Filtre, recherche, ajout, quantités, suppression, persistance et les trois messages WhatsApp (panier, achat direct, revendeur) sont justes, à la racine comme sous `/AxelorERP/`. La fiche publiée n'affiche plus qu'une fois « Numéro WhatsApp bientôt disponible ». |
| Performance | **8/10** | JS de 176 à 178 Ko compressés. Lighthouse de 92 à 97 en performance (100 ailleurs). Vignettes TikTok de 88 Ko au lieu de 204 Ko à la densité 2. Boucle vidéo coupée en 3G. Seul bémol : le LCP du catalogue reste à 2,7 s en simulation malgré le préchargement, car l'image n'est peinte qu'après le rendu React. |
| Accessibilité | **7/10** | Le zoom et le soulèvement sont bien coupés avec « réduire les animations », et les textes alternatifs sont justes. Mais en remontant au clavier, **le focus disparaît entièrement sous l'en-tête collant**, 8 à 17 fois par page (M14, WCAG 2.2 AA 2.4.11). axe le signale à 768 px en configuration 3 : `target-size`, 1 violation. |
| Finition | **8/10** | m64, m65, m67, m68, m69, m71, m72, m73 et m74 sont propres. Restent quatre détails, visibles par un œil exercé : m76 à m79. |

## Vérification des corrections annoncées

| Point | Annoncé | Mesuré | Verdict |
| --- | --- | --- | --- |
| **M11** bouton du bandeau | rond de 44 px | 44 × 44 px partout ; **12,2 %** de la bande à 360 px, **11,3 %** à 390 px, 5,7 % à 768 px, 3,1 % à 1440 px (contre 46 / 43 / 22 % au tour 7). Nom accessible « Arrêter le défilement des familles », `aria-pressed` false → true (`animation-play-state: paused`) → false (`running`). Fondu des bords par `mask-image` (24 px à gauche, 88 px à droite) : les pastilles glissent sous le bouton sans coupure nette. Masqué avec « réduire les animations » (`display: none`) | **Corrigé** (`c2-bandeau-360.jpg`, `c2-bandeau-390.jpg`, `c2-bandeau-1440.jpg`) |
| **M12** vignettes TikTok | palier 480w, `sizes` corrigé | Téléchargé pour 3 vignettes : 390×1 → `-320w`, **27,3 Ko** ; 390×2, 412×1,75, 360×2 et 768×2 → `-480w`, **88,4 Ko** (contre 204 Ko) ; 390×3 et 1440×2 → 640w, 145,6 Ko (cohérent avec la densité) ; 1024×1 et 1440×1 → `-320w`. Largeur affichée : 222 px à 390, 236 px à 412, 286 px à 1440 ; `sizes` concorde. Les 640w pèsent au plus 51 264 octets (< 60 Ko) | **Corrigé** |
| **M13** zoom en mouvement réduit | `motion-safe:group-hover` | Au survol, sans préférence : carte photo `scale=1.04`, carte dessin `scale=1.03 translate=0px -4px`, tuile photo `1.05`, tuile dessin `1.03 / 0 -4px`, vignette TikTok `1.04`, disque de lecture `1.1`, carte de la rangée `1.04`. **Avec `reduce` : `scale=none translate=none` pour les sept** | **Corrigé** |
| m63 LCP du catalogue | 4 premières cartes prioritaires | Les 4 premières cartes sont en `eager`, la 1ʳᵉ en `fetchpriority="high"`, et `catalogue.html` précharge `VEL-001` avec `imagesrcset` et `imagesizes`. Élément LCP à 412×1,75 : `<img loading="eager" src="/produits/VEL-001-400w.webp">`, demandé en 1ᵉʳ (48 ms). Mais le LCP simulé reste à 2,7 s (voir Performance) | **Corrigé** (gain non visible en simulation) |
| m64 cadre 4:3 | 4:3 à toutes les largeurs | Proportion du cadre **1,333** à 360, 390, 768, 1024 et 1440 px, en config. 2 comme en config. 3 (vidéo 960 × 720) | **Corrigé** |
| m65 image d'attente | `currentSrc` | `poster` égal à `currentSrc` : 480w (densité 1), 800w (densité 2), 1200w (densité 3). **Une seule** photo d'accueil téléchargée à chaque densité | **Corrigé** |
| m66 vidéo en 3G | 4G seulement | Voir « Vidéo » plus bas : 0 requête mp4 en 3G, en 2G, en slow-2g, avec `saveData` et avec `reduce` | **Corrigé** |
| m67 amorce de la rangée | 4,25 cartes | 5ᵉ carte visible sur **53 px** à 1024 px, et sur **68 px** à 1280, 1440 et 1920 px (contre 8 px). Mais au-delà de 1344 px, la rangée est coupée **avant le bord de l'écran** (m77) | **Corrigé**, avec un défaut nouveau |
| m68 TikTok, colonne vide | 3 colonnes | Avec 3 vidéos, le titre prend la 1ʳᵉ colonne et les vidéos les 3 autres (1024, 1440). Sans titre : aucun `<h3>`, nom accessible « Lire la vidéo : vidéo TikTok 3 » | **Corrigé**, mais liens en escalier (m76) |
| m69 attente du lecteur | vignette + indicateur | Lecteur ralenti à 3 s : la vignette reste, le disque tourne, `role="status"` « Chargement de la vidéo… », iframe à `opacity: 0`, focus déjà sur l'iframe. Après `load` : vignette retirée, iframe à `opacity: 1` | **Corrigé** (`c3-tiktok-attente-390.jpg`) |
| m70 double mention | ligne revendeur masquée | Config. 1, fiches VEL-001 et GEM-002 : **1** mention, pas de ligne revendeur, 0 lien `wa.me` | **Corrigé** |
| m71 photo sans article | écartée au build | `[dlec] Photo non publiée : produits/XYZ-999.webp …` ; 0 fichier `XYZ` dans `dist/produits/` ; `XYZ-999` absent du paquet JS (11 codes, tous du catalogue) | **Corrigé** |
| m72 focus du bouton vidéo | double anneau | `outline: 2px solid rgb(28,25,23)`, `offset 2px` et anneau blanc de 2 px (`box-shadow`) : lisible sur la vidéo verte comme sur la rouge | **Corrigé** (`c3-focus-pause-1440.jpg`, ×3) |
| m73 recherche qui rétrécit | 224 px partout | 224 px à 768, 1024, 1279, 1280, 1366 et 1440 px. Dès 1280 px, les 7 liens tiennent avec 20 px d'écart avant le champ, sans débordement | **Corrigé** (`c2-entete-1280.jpg`) |
| m74 nom répété | `alt=""` sur les cartes | Cartes du catalogue, de la rangée et du panier : `alt=""`. Visuel principal de la fiche : `alt="Vélo adulte"` | **Corrigé** |

**Bilan : 3 majeurs et 12 mineurs du tour 7 corrigés.** m75 (cases de `RETOURS.md`) n'est pas compté,
comme demandé.

## Problèmes

Captures dans `site_web/docs/captures/tour-8/` (préfixes `c1-`, `c2-`, `c3-` selon la configuration).

### Bloquants

Aucun.

### Majeurs

| # | Page · largeur | Capture | Constat | Correction attendue |
| --- | --- | --- | --- | --- |
| **M14** | Toutes les pages · toutes les largeurs (axe le signale à 768 px en config. 3 et 3 bis) | `c3-focus-cache-390.jpg`, `c3-cible-tiktok-768.jpg` | **Le focus clavier disparaît sous l'en-tête collant.** L'en-tête (`sticky top-0`, 57 px, 65 px dès 1024) n'est pas compensé : `scroll-padding-top` vaut `auto`. Quand le navigateur amène un élément focalisé dans l'écran, il le colle en haut, sous l'en-tête. C'est le cas en remontant au clavier (Maj+Tab), ou après un défilement à la molette. Mesure, en remontant depuis le bas de la page : accueil **8** arrêts masqués à 390 px, **17** à 768 px, 8 à 1440 px ; catalogue **14** à 390 px ; fiche 1 à 3. Beaucoup sont **entièrement** cachés (visibles sur 0 px) : logo du pied de page, « Ajouter Chaise au panier », « Écrire sur WhatsApp », filtres « Bébé et enfants » et « Meubles et décoration », lien « Catalogue » du fil d'Ariane. C'est un échec au critère WCAG 2.2 AA **2.4.11** (focus non masqué), contraire à « focus visible » (`INSTRUCTIONS.md`, section 3). axe le relève aussi : à 768 px, configurations 3 et 3 bis, accueil, après défilement complet : `target-size` sur le lien « TikTok » du bloc final, « partially obscured (smallest space is 96.8px by 14.6px) ». Le point obligatoire « axe à 0 aux 5 largeurs » n'est donc pas tenu. Le défaut existe depuis la première version de l'en-tête et n'avait pas été relevé aux tours précédents. Seules les ancres « Comment commander » et « Questions fréquentes » sont bien compensées (`scroll-mt-24` : titre à 96 px, sous un en-tête de 57 ou 65 px) | Ajouter sur `html` un `scroll-padding-top` supérieur à la hauteur de l'en-tête, par exemple `html { scroll-padding-top: 5rem; }` dans `index.css` (ou `scroll-pt-20` sur `<html>`). **Vérifié** par injection de cette seule règle sur le site servi : **0** arrêt masqué sur 9 parcours (3 pages × 390, 768 et 1440 px). Contrôle attendu : `c8-obscured.mjs` à 0, et axe à 0 aux 5 largeurs |

### Mineurs

| # | Page · largeur | Capture | Constat | Correction attendue |
| --- | --- | --- | --- | --- |
| m76 | Accueil, « Vu sur TikTok » · 768, 1024, 1440 | `c3-tiktok-1024.jpg`, `c3-tiktok-1440.jpg` | **Les liens « Voir sur TikTok » sont en escalier.** Leur position sous la vignette dépend de la longueur du titre : à 1024 px, 463, 439 et 403 px (60 px d'écart) ; à 768 px, 480, 456 et 420 px ; à 1440 px, 552, 552 et 516 px (la 3ᵉ vidéo n'a pas de titre). Sur une rangée de 3 cartes identiques, l'œil voit le décalage | Pousser le lien en bas de la carte (`mt-auto` dans l'`article` en `flex-col h-full`), ou réserver la hauteur de 2 lignes de titre (`min-h-[3rem]`) même sans titre |
| m77 | Accueil, « Notre sélection » · ≥ 1345 px | `c2-selection-1440.jpg` | La rangée déborde de 32 px à droite du contenu, puis s'arrête. À 1440 px, la 5ᵉ carte est coupée net à **1360 px**, suivie de **80 px de vide** jusqu'au bord de l'écran (320 px à 1920). La coupe verticale, en plein fond sable, ressemble à un défaut de rendu, plus qu'à une invitation à faire défiler. Jusqu'à 1344 px, la rangée va jusqu'au bord et l'effet est juste | Prolonger la rangée jusqu'au bord de l'écran sur grand écran, par exemple `lg:mr-[calc(50%-50vw)]` avec un `padding-right` équivalent. Ou ajouter un fondu sur les derniers 48 px de la rangée |
| m78 | Catalogue et rangée, ligne de délai · 768 (et cartes de largeur voisine) | `c3-delai-768.jpg`, `c3-accueil-768.jpg` | « Livré à Yaoundé sous 24 à / 48 h » : la fourchette est coupée en deux, et « 48 h » reste seul sur sa ligne. À 390 px, la coupure tombe bien (« sous / 24 à 48 h ») | Garder le délai d'un seul tenant : `whitespace-nowrap` sur la valeur de `delai_livraison_yaounde`, ou remplacer ses espaces par des espaces insécables au build |
| m79 | Accueil, en-têtes de « Notre sélection » et « Vu sur TikTok » · toutes | `c2-selection-1440.jpg`, `c3-accueil-390.jpg` | Les flèches de la rangée sont seules sur leur ligne, sous le bouton « Voir tout le catalogue » (ou « Notre compte TikTok »). On a deux commandes alignées à droite, empilées : environ 100 px entre le bouton et les cartes, à 390 comme à 1440 px, dont une ligne entière pour deux flèches | Mettre les flèches sur la ligne du bouton (`flex justify-between`), ou en bas à droite de la rangée. Sur mobile, où l'on fait défiler au doigt, on peut les masquer |

Points ouverts des tours précédents : m60 et m62 attendent toujours le vrai catalogue (sans changement).

## Points de contrôle obligatoires

| Point | Résultat |
| --- | --- |
| JS ≤ 200 Ko gzip | **Conforme** : `index-*.js` 148,3 Ko (config. 1), 148,9 Ko (2), 150,3 Ko (3 et 3 bis), plus `motion-features` 27,7 Ko ; transfert mesuré **176,4 à 178,3 Ko** |
| Lighthouse mobile (accueil, catalogue, fiche ; config. 1 et 2) | **Conforme** : performance 92 à 97, accessibilité, bonnes pratiques et SEO à 100 (tableau plus bas) |
| Poids total de l'accueil, par type, 3 configurations | **Mesuré** (tableau plus bas) |
| Taille réellement téléchargée sur mobile | **Conforme** : à 390×1, en-tête 480w, familles 400w, cartes 400w, TikTok 320w ; à 390×2, en-tête 800w, cartes 400w, TikTok **480w** |
| Photos < 80 Ko, accueil < 150 Ko | **Conforme** : article le plus lourd `GEM-001.webp`, 76 584 octets ; famille `GEM.webp`, 21 840 ; TikTok `1.webp`, 51 264 (plafond de 60 Ko) ; accueil `accueil.webp`, 57 466 ; vidéo 593 878 octets (< 1,5 Mo) |
| Préchargement | **Conforme** : accueil (photo d'en-tête), `catalogue.html` (VEL-001), `article/VEL-001.html` ; aucun sur `404.html`, ni sur GEM-002 (dessin), ni dans la config. 1 (0 balise) |
| Aucune 404 | **Conforme** : 5 251 requêtes journalisées. Config. 1 à 3 : 0 réponse 404. Config. 3 bis : seules `/AxelorERP/inexistant` (page 404 volontaire) et `/robots.txt` (racine, normal pour un site de projet GitHub Pages). Config. 1 : 0 requête vers une photo ou une vidéo |
| Vidéo : 4G ou API absente seulement | **Conforme** (détail plus bas) |
| TikTok : 0 requête avant le clic | **Conforme** : 0 requête vers un domaine TikTok, avant et après défilement complet, à 9 combinaisons de largeur et de densité |
| `prefers-reduced-motion` (émulation) | **Conforme** : zoom et soulèvement `none` (7 éléments), bandeau `animation-name: none`, bouton masqué, fondu droit ramené à 24 px, pas de vidéo, apparition au défilement sans translation (`translateY(12px)` → `none` d'un coup, opacité en fondu) |
| Contraste AA mesuré | **Conforme** : minimum 4,99:1 (tableau plus bas) |
| Sécurité | **Conforme** (section dédiée) |
| Console vide | **Conforme** : aucun message `error` ni `warning`, aucune `pageerror`, dans tous les scripts et toutes les configurations |
| axe à 0 aux 5 largeurs | **Non conforme** : 0 violation sur 84 analyses (config. 1 et 2), mais **1** à 768 px en config. 3 et 3 bis (M14) |
| Régressions du parcours de commande (config. 1 et 3) | **Aucune** (détail plus bas) |

## Poids de la page d'accueil

Transfert réel (gzip compris, cache désactivé), mesuré par le protocole de Chrome. « Chargement » :
4 s après `networkidle`. « Après défilement » : toute la page parcourue. Valeurs en Ko (1 Ko = 1 000
octets). Chrome réel, sans simulation de connexion : il annonce la 4G, la boucle se lance donc en
config. 3.

**Format téléphone de Lighthouse (412 px, densité 1,75) :**

| Config. | Moment | **Total** | HTML | CSS | Police | JS | Images | Vidéo |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 — publiée | chargement = après défilement | **230,4** | 1,2 | 10,3 | 42,1 | 176,4 | 0,4 (favicon) | 0 |
| 2 — photos | chargement | **278,0** | 1,3 | 10,3 | 42,1 | 177,0 | 47,3 | 0 |
| 2 — photos | après défilement | **333,7** | 1,3 | 10,3 | 42,1 | 177,0 | 103,1 | 0 |
| 3 — complète | chargement | **877,8** | 1,3 | 10,3 | 42,1 | 178,3 | 47,3 | 598,4 |
| 3 — complète | après défilement | **1 022,3** | 1,3 | 10,3 | 42,1 | 178,3 | 191,9 (dont TikTok 88,8) | 598,4 |

**Configuration 3 à 390 px, selon la densité :**

| Densité | Chargement | Après défilement | Images après défilement | Tour 7 (après défilement) |
| --- | --- | --- | --- | --- |
| 1 | 863,9 | 947,4 | 121,2 (TikTok 320w) | 1 034,5 |
| 2 | 873,5 | **1 018,0** | 191,9 (TikTok **480w**) | 1 135,8 |
| 3 | 974,1 | 1 385,1 | 554,7 (en-tête 1200w, cartes 800w, TikTok 640w) | 1 455,8 |

**Ordinateur (1440 px, densité 1) :** config. 1 : 230,4 ; config. 2 : 278,0 au chargement, 342,5
après défilement ; config. 3 : 943,3 au chargement, 1 035,5 après défilement (dont vidéo 663,9 avec
les plages relues).

En 3G, en 2G ou avec `saveData`, la config. 3 retombe au poids de la config. 2 plus les vignettes
TikTok, soit environ 420 Ko à 412×1,75, car aucune requête mp4 n'est faite. Sans vidéo, l'accueil
reste sous 345 Ko, dont la moitié en JS.

## Lighthouse mobile

Serveur de type Vercel, gzip. Indice de performance de la machine : 1 327 à 1 688.

| Config. | Page | Perf. | A11y | BP | SEO | FCP | LCP | TBT | CLS | Poids |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | Accueil | **96** | 100 | 100 | 100 | 1,8 s | 2,2 s | 150 ms | 0 | 225 Kio |
| 1 | Catalogue | **96** | 100 | 100 | 100 | 1,9 s | 2,2 s | 130 ms | 0 | 225 Kio |
| 1 | Fiche VEL-001 | **97** | 100 | 100 | 100 | 1,8 s | 2,2 s | 80 ms | 0 | 225 Kio |
| 2 | Accueil | **94** | 100 | 100 | 100 | 1,8 s | 2,7 s | 90 ms | 0 | 334 Kio |
| 2 | Catalogue | **94** | 100 | 100 | 100 | 1,9 s | 2,7 s | 100 ms | 0 | 298 Kio |
| 2 | Fiche VEL-001 (2 passages) | **92**, 97 | 100 | 100 | 100 | 1,9 / 1,8 s | 2,5 / 2,4 s | 220 / 50 ms | 0 | 273 Kio |
| 3 | Accueil (avec vidéo) | **94** | 100 | 100 | 100 | 1,8 s | 2,7 s | 110 ms | 0 | 792 Kio |
| 3 | Catalogue | **94** | 100 | 100 | 100 | 1,9 s | 2,7 s | 110 ms | 0 | 299 Kio |
| 3 | Fiche VEL-001 | **96** | 100 | 100 | 100 | 1,8 s | 2,5 s | 70 ms | 0 | 274 Kio |
| 3 bis `/AxelorERP/` | Accueil | **94** | 100 | 100 | 100 | 1,9 s | 2,8 s | 120 ms | 0 | 984 Kio |
| 3 bis `/AxelorERP/` | Catalogue | **94** | 100 | 100 | 100 | 1,9 s | 2,7 s | 110 ms | 0 | 299 Kio |

Tous les seuils sont atteints (85 / 95 / 95 / 90). Le 92 de la fiche (TBT 220 ms) est une variation
de la machine : le second passage donne 97. Le LCP du catalogue avec photos reste à 2,7 s. La photo
est bien demandée en premier (48 à 100 ms dans la cascade de Lighthouse), mais elle n'est peinte
qu'une fois le JS exécuté, car React construit la page. Ce n'est pas un défaut, et la marge reste
de 9 points. Lighthouse n'a pas pu remplir l'audit `largest-contentful-paint-element`
(« Dependency "RootCauses" failed … 'frame_sequence' ») ; l'élément LCP a donc été mesuré avec un
`PerformanceObserver` :

- accueil : `accueil-800w.webp` (eager) ;
- catalogue : `VEL-001-400w.webp` (**eager**, contre lazy au tour 7) ;
- fiche : `VEL-001-800w.webp` (eager).

## Vidéo d'accueil (config. 3, 390 px)

| Contexte | Vidéo | Requêtes mp4 |
| --- | --- | --- |
| API `navigator.connection` absente (Safari, Firefox) | présente, en lecture, `preload="none"`, `poster="/accueil/accueil-480w.webp"` | 3 (plages), la 1ʳᵉ 212 ms après `load` |
| 4G | en lecture | 1, 212 ms après `load` |
| Chrome réel, sans simulation | en lecture | 1, 202 ms après `load` |
| 3G | **absente** | 0 |
| 2G, slow-2g | **absente** | 0 |
| `saveData` avec 4G | **absente** | 0 |
| « Réduire les animations » avec 4G | **absente** | 0 |
| « Réduire les animations » sans API | **absente** | 0 |

Conforme à la décision du 12/12 (`photos-produits.md`). Bouton pause rond de 44 px, double anneau
de focus (m72).

## Parcours fonctionnel (390 px)

Mêmes résultats en configuration 1 (sans numéro) et 3 (numéro factice), puis en 3 bis :

| Étape | Résultat |
| --- | --- |
| Catalogue, filtre « Vélos et pièces » | 11 articles, puis 2, `?famille=VEL` |
| Recherche | « velo » 2, « frigo » 2, « tele » 1, « zzzz » 0 (« Aucun article ne correspond »), « VEL-001 » 1 ; l'URL suit (`?q=`) |
| Ajout depuis les cartes | Tiroir ouvert : « Votre panier (1 article) », puis « (2 articles) » |
| Fiche GEM-002, quantité 3 | Quantités 1, 1, 3 ; + → 1, 1, 4 ; − → 1, 1, 3 ; saisie 150 → 1, 1, **99** (plafond) |
| Suppression | Chaîne de vélo ajoutée puis retirée : 4 lignes, puis 3 |
| Rechargement | « Ouvrir le panier, 101 articles, 23 853 000 FCFA » ; quantités, nom « Awa Test & Fils » et quartier « Bastos #3 » conservés |
| Config. 1 (sans numéro) | Panier : bouton « Commander sur WhatsApp » `disabled`, mention « Numéro WhatsApp bientôt disponible », 0 lien `wa.me`. Fiche : une seule mention, pas de ligne revendeur |
| Config. 3 | Lien `wa.me` en `target="_blank"`, `rel="noopener noreferrer"` ; messages ci-dessous |
| Clavier vers l'avant (1440, 390) | Évitement, logo, navigation, recherche, panier, CTA, **pause vidéo**, **bandeau** (44 × 44), « À la une », tuiles, rangée, vignettes TikTok (Entrée → focus sur l'iframe), pied de page : focus visible à chaque arrêt |
| Clavier vers l'arrière | **Non conforme** (M14) |

Lien WhatsApp du panier (config. 3) :

```
https://wa.me/237690000000?text=Bonjour%20DLEC%20Company%2C%20je%20souhaite%20commander%20%3A%0A%0A%E2%80%A2%20V%C3%A9lo%20adulte%20(r%C3%A9f.%20VEL-001)%0A%20%201%20%C3%97%2085%E2%80%AF000%C2%A0FCFA%20%3D%2085%E2%80%AF000%C2%A0FCFA%0A%E2%80%A2%20Marmite%2010%20L%20(r%C3%A9f.%20VAI-001)%0A%20%201%20%C3%97%208%E2%80%AF000%C2%A0FCFA%20%3D%208%E2%80%AF000%C2%A0FCFA%0A%E2%80%A2%20R%C3%A9frig%C3%A9rateur%20300%20L%20(r%C3%A9f.%20GEM-002%2C%20sur%20commande)%0A%20%2099%20%C3%97%20240%E2%80%AF000%C2%A0FCFA%20%3D%2023%E2%80%AF760%E2%80%AF000%C2%A0FCFA%0A%0ATotal%20%3A%2023%E2%80%AF853%E2%80%AF000%C2%A0FCFA%0A%0ANom%20%3A%20Awa%20Test%20%26%20Fils%0AQuartier%20%3A%20Bastos%20%233%0A%0AMerci%20de%20me%20confirmer%20la%20disponibilit%C3%A9%20et%20la%20livraison.
```

Message décodé :

```
Bonjour DLEC Company, je souhaite commander :

• Vélo adulte (réf. VEL-001)
  1 × 85 000 FCFA = 85 000 FCFA
• Marmite 10 L (réf. VAI-001)
  1 × 8 000 FCFA = 8 000 FCFA
• Réfrigérateur 300 L (réf. GEM-002, sur commande)
  99 × 240 000 FCFA = 23 760 000 FCFA

Total : 23 853 000 FCFA

Nom : Awa Test & Fils
Quartier : Bastos #3

Merci de me confirmer la disponibilité et la livraison.
```

Le même lien, octet pour octet, sous `/AxelorERP/`. Les calculs sont justes. `&`, `#`, les accents,
les espaces fines et insécables, et les sauts de ligne sont encodés.

Bouton « Commander sur WhatsApp » de la fiche ELE-001 (libellé corrigé dans le script) :

```
Bonjour DLEC Company, je souhaite commander :

• Téléviseur 43 pouces (réf. ELE-001)
  1 × 160 000 FCFA = 160 000 FCFA

Total : 160 000 FCFA

Merci de me confirmer la disponibilité et la livraison.
```

Lien revendeur de la même fiche :

```
Bonjour DLEC Company, je suis revendeur.
Article : Téléviseur 43 pouces (réf. ELE-001)
Pouvez-vous m’indiquer votre prix revendeur ou en lot ?
Quantité envisagée : 
```

## Contraste des couleurs de famille (mesuré)

Couleurs calculées par Chrome (config. 3, accueil, catalogue, fiche), fond reconstitué par
composition des calques, formule WCAG 2.x.

| Élément | Paire la plus faible | Plage | Seuil |
| --- | --- | --- | --- |
| Pastilles du bandeau (18 px, gras) | MEU `rgb(86,106,28)` sur `rgb(231,236,211)` : **4,99:1** | 4,99 à 5,71 | 4,5 (3 pour un texte de cette taille) |
| Badge de famille des cartes (14 px, 600) | MEU sur blanc : **6,04:1** | 6,04 à 7,11 | 4,5 |
| Nombre d'articles sur la tuile (14 px) | VEL `rgb(87,83,78)` sur `rgb(211,235,233)` : 6,11:1 | 6,11 à 6,30 | 4,5 |

Nouveaux éléments : le pictogramme du bouton du bandeau est encre sur blanc, au-delà de 15:1. Le badge
« Chargement de la vidéo… » est encre sur blanc à 90 %, au moins 15:1 quelle que soit la vignette.
Pour le double anneau du bouton vidéo, l'encre et le blanc ne peuvent pas se perdre tous les deux
sur la même image. Toutes les paires passent AA. axe classe `color-contrast` en « incomplet » sur
82 analyses : textes posés sur une photo ou sur l'ombre d'une pastille, qu'il ne peut pas trancher.

## Sécurité

- `git ls-files | grep -iE '\.(webp|jpe?g|png|mp4|mov|gif|avif)$'` hors `site_web/docs/captures/` : `site_web/app/public/og-image.png` seulement.
- `git check-ignore -v` : `site_web/photos_source/` (ligne 13 du `.gitignore`), `app/public/produits/`, `familles/`, `accueil/`, `tiktok/` (lignes 16 à 19).
- Aucun `.env` suivi ; seuls `.env.example` et `axelor_scripts/.env.example`, aux valeurs de remplissage (« a_remplacer… », « colle… »).
- Paquet JS des 3 configurations : aucune clé de prix d'achat, de coût, de marge, de fournisseur ni de quantité (seuls `marginTop` et `marginBottom`, des styles). Les 11 codes sont ceux du catalogue d'exemple, sans `XYZ-999`. Aucun chemin local (`AppData`, `scratchpad`, nom d'utilisateur).
- `config/boutique.json` inchangé (numéro, TikTok et Facebook vides) ; `git status` propre en dehors des livrables.

## Console

**Aucun message** `error` ni `warning`, et aucune `pageerror` :

- dans les captures des 3 configurations, aux 5 largeurs ;
- dans les mesures M11 à m74, les contextes de connexion et de mouvement réduit, et le lecteur TikTok ralenti ;
- dans les parcours fonctionnels (1, 3, 3 bis) et clavier.

Seul événement réseau : des requêtes `Range` vers `accueil.mp4` interrompues par Chrome
(`net::ERR_ABORTED`) quand il change de plage. C'est le fonctionnement normal du lecteur vidéo.

Journal du build de la config. 3, mot pour mot (avertissements voulus, provoqués par la boutique
piégée et par la photo `XYZ-999`) :

```
[dlec] Vidéo TikTok n° 4 ignorée : adresse invalide « https://example.com/video/1 » (attendu : https://www.tiktok.com/@compte/video/<numéro>).
[dlec] Vidéo TikTok n° 5 ignorée : la vignette public/tiktok/9.webp n’existe pas (lancer npm run photos).
[dlec] Vidéo TikTok n° 6 ignorée : vignette invalide : chemin dans public/, en .webp, sans « .. » (exemple : « tiktok/1.webp », produite par npm run photos).
[dlec] Photo non publiée : produits/XYZ-999.webp (aucun article « XYZ-999 » dans le catalogue).
[dlec] 3 fichier(s) de photos non référencé(s) retiré(s) de dist/.
```

Config. 2 : `Photo non publiée : produits/XYZ-999.webp …` et `12 fichier(s) de photos non
référencé(s) retiré(s) de dist/` (les 9 vignettes TikTok non déclarées et les 3 tailles de
`XYZ-999`). Config. 1 : aucun avertissement.

## Accessibilité

- **axe-core** (tags `wcag2a`, `wcag2aa`, `wcag21a`, `wcag21aa`, `wcag22aa`, `best-practice`), **180 analyses** :
  - pages : accueil, catalogue, fiches VEL-001 et GEM-002, recherche vide, page 404, panier ouvert, TikTok après le clic ;
  - largeurs : 360, 390, 768, 1024 et 1440 px, plus « réduire les animations » à 390 px ;
  - configurations : 1, 2, 3 et 3 bis.

  Résultat : **0 violation sur 178 analyses, 1 violation sur 2** (config. 3 et 3 bis, accueil, 768 px), mot pour mot :

  ```
  target-size (1) .lg\:items-end.gap-4.flex-col > .flex-wrap > li > .border-on-dark-muted\/50.hover\:border-bg[target="_blank"] :: Fix any of the following:   Target has insufficient size because it is partially obscured (smallest space is 96.8px by 14.6px, should be at least 24px by 24px)   Target has insufficient space to its closest neighbors. Safe clickable space has a diameter of 21.6px instead of at least 24px.
  ```

  Cause vérifiée (`c8-target.mjs`) : après le défilement, le lien « TikTok » du bloc final est en haut de l'écran (de 21 à 65 px), sous l'en-tête collant (de 0 à 57 px). C'est M14.
- **Focus masqué** (Maj+Tab, `c8-obscured.mjs`) : voir M14. Avec `scroll-padding-top: 5rem` injecté : 0 arrêt masqué.
- **Cibles tactiles** : boutons de 44 à 48 px, bouton du bandeau de 44 × 44, vignettes TikTok de 222 × 395 px. Les noms de carte (21 à 24 px de haut) sont des liens étirés sur la carte, et le champ de quantité est dans un sélecteur de 44 px : admis aux tours précédents.
- **Débordement horizontal** : 0 px partout, dans les 3 configurations.

## Regard de directeur de création

- **Le haut de l'accueil est enfin abouti.** Le cadre 4:3 tient à toutes les largeurs, et à 1024 px la photo est centrée verticalement face au texte. Sous le héros, le bandeau défile en couleurs avec un petit bouton rond discret, à la manière des grandes enseignes. Sur téléphone, on voit enfin deux pastilles et demie au lieu d'une pastille et d'un gros bouton blanc.
- **« Vu sur TikTok » a l'air d'une vraie section éditoriale** : un titre en colonne à gauche, trois vignettes verticales égales, une attente habillée au clic. Le dernier défaut tient au rythme : les liens « Voir sur TikTok » montent et descendent selon le titre (m76).
- **« Notre sélection »** annonce mieux la suite (68 px de la 5ᵉ carte). Mais sur un écran de 1440 px, la carte s'arrête net à 80 px du bord, en plein vide (m77). Sur un écran de bureau, c'est la seule image qui fait « bug ».
- **Impression générale** : une vitrine moderne, rapide, au parcours de commande sans faute, dont la retouche est maintenant visible à l'œil. Le seul point qui empêche la validation n'est pas visuel : un utilisateur au clavier perd le focus sous l'en-tête (M14), et la correction tient en une ligne de CSS, déjà vérifiée.

## Captures

Toutes dans `site_web/docs/captures/tour-8/`, en JPEG compressé (38 fichiers, 1,96 Mo). Les pleines
pages de 1024 et 1440 px sont réduites de moitié en largeur.

| Captures | Contenu |
| --- | --- |
| `c1-accueil-{360,390,768,1024,1440}.jpg` | Configuration publiée, accueil aux 5 largeurs |
| `c1-catalogue-390.jpg`, `c1-fiche-390.jpg`, `c1-recherche-vide-390.jpg`, `c1-panier-390.jpg` | Configuration publiée : une seule mention « bientôt disponible » (m70) |
| `c2-accueil-{390,1440}.jpg`, `c2-catalogue-{390,1440}.jpg`, `c2-fiche-{390,1440}.jpg`, `c2-recherche-vide-1024.jpg`, `c2-panier-768.jpg` | Photos de test |
| `c3-accueil-{360,390,768,1024,1440}.jpg`, `c3-fiche-surcommande-390.jpg` | Configuration complète : vidéo 4:3, bandeau « À la une », TikTok en 3 colonnes |
| `c2-bandeau-{360,390,1440}.jpg` | Bandeau et bouton rond (M11), en ×2 |
| `c2-entete-1280.jpg` | Recherche de 224 px avec les 7 liens (m73) |
| `c2-selection-1440.jpg` | Amorce de 68 px, coupée à 80 px du bord (m67, m77) |
| `c3-tiktok-{1024,1440}.jpg` | 3 colonnes (m68), liens en escalier (m76) |
| `c3-tiktok-attente-390.jpg` | Attente du lecteur (m69) |
| `c3-reduit-accueil-390.jpg` | « Réduire les animations » : bandeau immobile, sans bouton, sans vidéo |
| `c3-focus-pause-1440.jpg` | Double anneau du bouton vidéo, ×3 (m72) |
| `c3-focus-cache-390.jpg` | Focus sur le logo du pied de page, entièrement caché sous l'en-tête (M14) |
| `c3-cible-tiktok-768.jpg` | Position relevée par axe : lien « TikTok » sous l'en-tête (M14) |
| `c3-delai-768.jpg` | « 24 à / 48 h » coupé (m78) |
| `c1-panier-recharge-390.jpg`, `c3-panier-recharge-390.jpg` | Panier après rechargement (persistance), sans puis avec numéro |

## Verdict

**À corriger.** Il n'y a aucun bloquant, mais il reste **1 majeur** :

- **M14** : focus clavier masqué par l'en-tête collant (WCAG 2.2 AA 2.4.11) ; axe n'est pas à 0 à 768 px en configuration 3.

La note d'accessibilité est donc à 7. Les trois majeurs du tour 7 (M11, M12, M13) et les mineurs m63
à m74 sont tous corrigés, et je l'ai vérifié par la mesure. Les budgets sont tenus : JS de 176 à
178 Ko, Lighthouse de 92 à 97, 100 ailleurs, accueil de 230 à 343 Ko sans vidéo. Le parcours de
commande est sans régression.

Correction attendue : `html { scroll-padding-top: 5rem; }`, déjà vérifiée par injection (0 arrêt
masqué, contre 8 à 17). Ensuite, relancer axe aux 5 largeurs. Les mineurs m76 à m79 sont de la
finition. m76 et m77 se voient sur ordinateur, et se corrigent en quelques classes.
