# Critique du site vitrine DLEC — tour 7 (retours du 10/12/2026)

Relecture du 12 décembre 2026, branche `site-web`, commit `b41d3bf` (« boucle d'accueil lancée après
le chargement, bouton pause de taille fixe »). La grille principale est la section 2026-12-10 de
`RETOURS.md`, avec les principes retenus de `inspiration.md` (section 6) et `photos-produits.md`.
Le site a été construit, servi comme sur Vercel, puis regardé comme le ferait un client exigeant.

**À propos des photos.** Les photos des captures sont des images synthétiques marquées « TEST »,
fabriquées pour ce tour. Ce rapport juge la mise en page, les recadrages, les tailles et le poids,
pas le contenu des images. Aucune vraie photo de DLEC n'apparaît dans `captures/tour-7/`.

## Méthode

- **Contrôles du code.** `npm ci` (0 vulnérabilité). `npm run lint` passe sans avertissement. `npm test` affiche `87 cas réussis sur 87` et `6 cas réussis sur 6`. `tsc --noEmit` passe (dans `npm run build`).
- **Trois builds, servis à la racine `/`** par un serveur local qui imite `vercel.json` (fichier, `cleanUrls`, réécriture vers `index.html`). Il compresse aussi en gzip, gère les requêtes `Range` pour la vidéo et journalise chaque requête.

  | Config. | Contenu | Construction |
  | --- | --- | --- |
  | **1 — publiée** | `boutique.json` commité (vide), aucune photo | `public/{produits,familles,accueil,tiktok}` déplacés hors de `public/` le temps du build, puis remis |
  | **2 — photos de test** | photos synthétiques, sans vidéo, `boutique.json` vide | `npm run photos` relancé (18 fichiers, « Terminé sans échec ») ; `accueil.mp4` mis de côté le temps du build, puis remis |
  | **3 — complète** | photos, boucle vidéo, boutique factice | `DLEC_BOUTIQUE=…/boutique.test.json npm run build` |
  | 3 bis | idem, base GitHub Pages | `MSYS_NO_PATHCONV=1 VITE_BASE=/AxelorERP/ DLEC_BOUTIQUE=… npm run build`, servi sous `/AxelorERP/` (404 sinon) |

- **Outils** (Playwright avec Chrome, axe-core, Lighthouse 12) :
  - captures pleine page à 360, 390, 768, 1024 et 1440 px : accueil, catalogue, fiche VEL-001, recherche vide et panier rempli, plus la fiche GEM-002 (sur commande) à 390 et 1440 ;
  - gros plans en ×2 ;
  - relevé de la console, des réponses 4xx et 5xx, des débordements, des textes « undefined » ou « NaN » et des cibles tactiles ;
  - audit des `<img>` à l'ouverture (`loading`, `width`, `height`, `srcset`, `sizes`, position par rapport à la ligne de flottaison), puis de la taille réellement téléchargée (`currentSrc`) ;
  - poids transféré, mesuré par le protocole de Chrome (CDP), cache désactivé ;
  - contraste mesuré sur les couleurs calculées par le navigateur ;
  - contextes « réduire les animations », `saveData` et 2G (par `navigator.connection` simulé) ;
  - parcours au clavier.
- `site_web/app/` n'a pas été modifié. `public/` est remis en place (photos et vidéo présentes), et `dist/` est reconstruit avec la configuration par défaut.

## Notes

| Critère | Note | Justification |
| --- | --- | --- |
| Impact visuel | **7/10** | Les photos donnent enfin de la vie : tuiles colorées, rangée défilante, section TikTok et bandeau « À la une » forment une page riche et ordonnée. Mais à 360 et 390 px, le bandeau défilant est à moitié masqué par son propre bouton (M11), juste sous l'en-tête. |
| Cohérence de la charte | **8/10** | Les teintes de famille s'accordent au sable, et la terre cuite reste réservée aux actions. Le bandeau sombre « À la une » répond au bloc final. Seuls écarts : la grosse pastille blanche du bouton « Arrêter le défilement », et le contour d'accent peu visible sur la vidéo (m72). |
| Ergonomie mobile | **7/10** | Les cibles font 44 px, rien ne déborde et les rangées s'accrochent bien au doigt. Mais le bandeau est masqué à 43-46 % (M11), un téléphone courant télécharge les vignettes TikTok en grande taille (M12), et la photo d'accueil est recadrée différemment selon la largeur (m64). |
| Parcours de commande | **9/10** | Filtre, recherche (y compris celle de l'en-tête), panier, persistance et message WhatsApp sont justes. Le lien revendeur a son propre message, et le délai « Livré à Yaoundé sous 24 à 48 h » ne promet rien pour un article sur commande. Seul défaut : le double « bientôt disponible » de la fiche publiée (m70). |
| Performance | **7/10** | Les budgets sont tenus : Lighthouse de 93 à 97 partout, et 175 à 177 Ko de JS compressé. Mais les vignettes TikTok pèsent 204 Ko sur un téléphone ordinaire (M12). Les photos de la première rangée du catalogue sont en lazy alors qu'elles sont l'élément LCP (m63), et la boucle de 594 Ko se lance aussi en 3G (m66). |
| Accessibilité | **8/10** | axe : 0 violation sur 90 analyses, Lighthouse 100 partout, clavier complet, focus visible, contrastes AA mesurés. Mais le zoom au survol n'est pas coupé avec « réduire les animations » (M13), et chaque carte photo répète le nom de l'article (m74). |
| Finition | **7/10** | On voit une tranche de 8 px d'une cinquième carte à 1440 px (m67), une colonne vide dans la rangée TikTok (m68), un rectangle noir sans indicateur au clic sur une vidéo (m69), et la photo d'accueil coupée en haut et en bas à 768 px (m64). |

## État des retours du 10/12

| Retour | État | Constat |
| --- | --- | --- |
| [Bloquant] Photos réelles des articles | **Prêt, en attente des photos** | La chaîne fonctionne de bout en bout : `npm run photos`, WebP carrés de 1200, 800 et 400 px, tous sous 80 Ko (le plus lourd : `GEM-001.webp`, 76 584 octets), puis détection au build. Les dessins restent en repli (MEU-002, ELE-002, GEM-002, VAI-002 en config. 2). Les photos réelles attendent l'accord de DLEC : `photos_source/` et les 4 dossiers de sortie sont ignorés par git |
| [Design] Vraie image en haut de l'accueil | **Fait, avec un défaut** | Photo préchargée (`<link rel="preload" … imagesrcset … fetchpriority="high">`, sur l'accueil seulement), ou boucle vidéo. Le titre et les boutons restent sur le sable, lisibles. Mais le cadre change de proportion selon la largeur (m64) |
| [Contenu] Section « Vu sur TikTok » | **Fait, avec un défaut** | 0 requête vers un domaine TikTok avant le clic, iframe au clic, focus sur le lecteur. Mais les vignettes sont trop lourdes sur téléphone (M12) |
| [Design] Tuiles « Nos familles » en photo | **Fait** | Photo 5:3 dans la tuile teintée, le dessin en repli (MEU et BEB en config. 2) |
| apple.com, nike.com, oraimo.com, ikea.com, amazon.com, alibaba.com | **Appliqués en principes** | Voir « Inspiration » plus bas |
| [Design] Animations légères | **Fait, avec un défaut** | Zoom au survol, apparition au défilement, bandeau défilant avec bouton d'arrêt. Mais le zoom reste actif avec « réduire les animations » (M13) |
| [Design] Couleur par famille | **Fait** | Teintes sur les tuiles, badges, bandeau et fonds de dessin. Contrastes AA mesurés (tableau plus bas) |
| [Bloquant] Règles d'image | **Partiel** | WebP, `width` et `height` partout, lazy sous la ligne de flottaison, photo d'accueil de 57 Ko préchargée, 0 erreur 404. Mais `srcset` sert la grande vignette TikTok aux téléphones (M12), et la première rangée du catalogue est en lazy au-dessus de la ligne (m63) |
| [Bloquant] Vidéos | **Fait** | MP4 de 594 Ko (< 1,5 Mo), `preload="none"`, `poster`, muet, en boucle, `playsinline`. Aucune requête vidéo avant l'événement `load`. Pas de vidéo avec « réduire les animations », avec `saveData`, en 2G ni en slow-2g. Bouton pause rond de 44 px. TikTok seulement au clic |
| [Bloquant] Budgets | **Tenus** | JS initial de 147,4 à 149,4 Ko compressés, 175 à 177 Ko avec `motion-features`. Lighthouse : voir plus bas. Poids de l'accueil mesuré pour les 3 configurations (plus bas) |

Les cases de `RETOURS.md` ne sont pas encore cochées, alors que la plupart des points sont traités
(INSTRUCTIONS, section 7 : cocher avec la date et le commit). Voir m75.

## Problèmes

Captures dans `site_web/docs/captures/tour-7/` :

- `c1-` : configuration publiée ;
- `c2-` : photos de test ;
- `c3-` : configuration complète.

### Bloquants

Aucun.

### Majeurs

| # | Page · largeur | Capture | Constat | Correction attendue |
| --- | --- | --- | --- | --- |
| **M11** | Accueil, bandeau défilant des familles · 360, 390 (et 768) | `c2-bandeau-360.jpg`, `c2-bandeau-390.jpg`, `c2-accueil-390.jpg` | **Le bouton « Arrêter le défilement » couvre presque la moitié du bandeau.** Il mesure 166 px de large, sur 360 px (**46 %**) et sur 390 px (**43 %**) ; c'est encore 22 % à 768 px. Sur téléphone, on ne voit qu'une pastille et demie, coupée net par une grosse pastille blanche avec ombre. Le bouton devient l'élément le plus visible de la bande, juste sous le héros, alors que ce bandeau devait apporter « de la vie » et de la couleur. C'est la largeur de la majorité des clients | Un bouton rond de 44 px avec pictogramme pause / lecture et un nom accessible (« Arrêter le défilement des familles »), comme le bouton de la vidéo. Ou le placer hors de la bande (à droite du titre « Nos familles »). Garder `aria-pressed` et `motion-reduce:hidden` |
| **M12** | Accueil, « Vu sur TikTok » · téléphones de densité ≥ 1,5 (390 × 2, 390 × 3, 412 × 1,75) | `c3-tiktok-390.jpg` ; mesure ci-dessous | **Les téléphones courants téléchargent la grande vignette** : `tiktok/1.webp`, `2.webp` et `3.webp` (640 × 1138), soit 51 + 74 + 78 = **204 Ko**, au lieu de 9,7 + 8,4 + 9,7 = 28 Ko pour les `-320w`. C'est **les deux tiers du poids des images de l'accueil** (306,8 Ko après défilement). La petite taille n'arrive qu'à la densité 1, qui n'existe presque plus sur téléphone. Deux causes. 1) L'échelle des tailles n'a pas de palier : 320, puis 640. 2) `sizes` annonce `70vw` (273 px à 390), alors que la vignette affichée mesure **222 px** (62 % de la rangée). À la densité 2, il faut 444 px : le navigateur prend donc 640. La règle de `RETOURS.md` (« `srcset` pour servir une petite image sur mobile ») n'est pas tenue pour ces images | Ajouter une taille `-480w` dans `scripts/photos.mjs` pour les vignettes TikTok. Corriger `IMAGE_SIZES.tiktok`, en suivant `VIDEO_ITEM` : `(min-width: 64rem) 290px, (min-width: 48rem) 31vw, (min-width: 40rem) 40vw, 58vw`. Objectif : 480w à la densité 2 sur 390 px (environ 25 à 35 Ko par vignette). Vérifier aussi qu'un 640w de 9:16 reste nettement sous 80 Ko (78 Ko aujourd'hui) |
| **M13** | Cartes d'article, tuiles de famille, vignettes TikTok · toutes, avec « réduire les animations » | `c3-reduit-accueil-390.jpg` ; mesure ci-dessous | **Le zoom au survol n'est pas coupé.** Avec `prefers-reduced-motion: reduce`, la photo de la carte mesure `scale=1.04` au survol, comme sans la préférence. Seule la transition est ramenée à 0,01 ms : la photo **saute** de 4 % au lieu de grossir doucement. Même résultat sur la vignette TikTok (`scale=1.04`). La cause : Tailwind 4 écrit `group-hover:scale-[1.04]` dans la propriété CSS **`scale`**, alors que `motion-reduce:transform-none` ne remet à zéro que **`transform`**. Le même défaut touche le soulèvement des dessins (`-translate-y-1` passe par `translate`). `inspiration.md` (6.3) affirme « `motion-reduce:transform-none` : pas de zoom », ce qui est faux. C'est un point de contrôle obligatoire du tour | Remplacer `motion-reduce:transform-none` par `motion-reduce:scale-none motion-reduce:translate-none` (ou ajouter les deux). Les endroits : `PHOTO_ZOOM_CLASSES` et `LIFT_CLASSES` (`ProductVisual.tsx`), `HOVER_ZOOM` (`FamilyGrid.tsx`), `TikTokThumbnail` et son disque de lecture. Ou ajouter dans le bloc `@media (prefers-reduced-motion: reduce)` de `index.css` une règle `scale: none; translate: none` sur ces éléments. Contrôle : `getComputedStyle(img).scale === 'none'` au survol |

Mesure M13 (1440 px, catalogue de la config. 3, souris sur la carte) :

```
no-preference carte photo : scale=1.04 translate=none transform=none transition=transform, translate, scale, rotate/0.3s
reduce        carte photo : scale=1.04 translate=none transform=none transition=transform, translate, scale, rotate/1e-05s
no-preference vignette TikTok : scale=1.04
reduce        vignette TikTok : scale=1.04
```

### Mineurs

| # | Page · largeur | Capture | Constat | Correction attendue |
| --- | --- | --- | --- | --- |
| m63 | Catalogue · toutes (avec photos) | — (mesure LCP) | **L'image LCP du catalogue est en `loading="lazy"`.** Au format Lighthouse (412 px, densité 1,75), l'élément LCP est `<img loading="lazy" src="/produits/VEL-001-400w.webp">`. Les cartes de la première rangée sont au-dessus de la ligne de flottaison (top 413 px à 390, 462 px à 1440), mais toutes en lazy. LCP du catalogue : 2,5 à 2,7 s avec photos, contre 2,2 s sans | Passer `priority` (eager, `fetchpriority="high"` pour la première) aux 2 premières cartes sous 768 px et aux 4 premières au-delà. Plus simplement : aux 4 premières de la grille |
| m64 | Accueil, photo ou vidéo d'en-tête · 360, 768, 1024 | `c2-photo-accueil-768.jpg`, `c2-photo-accueil-1024.jpg`, `c3-accueil-360.jpg` | **Le cadre de l'en-tête n'est jamais en 4:3, alors que la photo l'est** (1200 × 900) et que la vidéo de test aussi (960 × 720). Proportion mesurée du cadre : **0,93 à 360 et à 1024 px** (30 % de la largeur coupée), **1,73 à 768 px** (23 % de la hauteur coupée), 1,19 à 1440 px. À 768 px, la mention « TEST accueil » en bas de l'image est coupée. À 360 px, « TEST vidéo » perd sa dernière lettre. Avec une vraie photo « en situation » (un salon, une cuisinière), on coupera le haut d'un réfrigérateur ou les côtés d'un salon. `photos-produits.md` promet seulement que « le recadrage 4:3 coupe les bords » | Fixer le cadre à `aspect-[4/3]` à toutes les largeurs, quitte à le réduire à 1024 px. Ou documenter dans `photos-produits.md` une zone sûre (le carré central) et recadrer en conséquence |
| m65 | Accueil avec vidéo · densités 1 et 3 | — (journal réseau) | **L'image d'attente est toujours la variante 800w**, alors que l'`<img>` du héros prend 480w à la densité 1 et 1200w à la densité 3. Deux photos d'accueil sont donc téléchargées : 9,2 + 18,8 Ko à 390 × 1, 57,6 + 18,8 Ko à 390 × 3 | Passer en image d'attente la `currentSrc` de l'`<img>` une fois chargée. Ou se passer de `poster`, puisque la photo est déjà sous la vidéo (la vidéo n'apparaît qu'en lecture) |
| m66 | Accueil avec vidéo · téléphone en 3G ou 4G | — (poids ci-dessous) | **La boucle de 594 Ko se lance aussi en 3G.** Elle n'est coupée qu'en 2G, avec `saveData` ou avec « réduire les animations ». Sur un téléphone à 390 px, l'accueil passe de 0,33 Mo (config. 2) à **1,03-1,46 Mo** (config. 3), dont 594 Ko pour un décor muet. La règle de `RETOURS.md` est respectée à la lettre, mais l'objectif de Luciano est « rapide sur un téléphone moyen en 3G/4G à Yaoundé » | Ajouter `'3g'` à `SLOW_CONNECTIONS`, ou ne lancer la boucle qu'à partir de 768 px (le téléphone garde la photo). À trancher avec Luciano |
| m67 | Accueil, « Notre sélection » · 1440 | `c2-selection-1440.jpg`, `c2-accueil-1440.jpg` | La rangée laisse voir **8 px** de la 5ᵉ carte (bord et ombre, de 1352 à 1360 px) : c'est trop peu pour annoncer une suite, et cela ressemble à un débordement. À 360, 390 et 768 px, l'amorce de 25 à 40 px fonctionne bien | Sur grand écran, soit une amorce franche (au moins 48 px, par exemple 4,25 cartes), soit 4 cartes exactes avec les seuls boutons |
| m68 | Accueil, « Vu sur TikTok » · 1024, 1440 | `c3-tiktok-1440.jpg` | Avec 3 vidéos, la rangée est calibrée pour 4 : une **colonne vide** à droite, sous le bouton « Notre compte TikTok ». La 3ᵉ vidéo, sans titre, affiche « Vidéo TikTok » en titre de carte : un texte de remplissage visible | Répartir la largeur selon le nombre de vidéos (3 colonnes s'il y en a 3). Sans titre, ne pas afficher de `<h3>` et garder « Lire la vidéo » comme nom accessible |
| m69 | Accueil, vignette TikTok après le clic · toutes | `c3-tiktok-clic-390.jpg` | Au clic, la vignette disparaît tout de suite et laisse un **rectangle noir** jusqu'au chargement du lecteur : plusieurs secondes en 3G, sans aucun signe que quelque chose se passe | Garder la vignette sous l'iframe, avec un indicateur discret (« Chargement de la vidéo… »), jusqu'à l'événement `load` de l'iframe |
| m70 | Fiche, configuration publiée · toutes | `c1-fiche-390.jpg` | Sans numéro, la fiche affiche **deux fois** « Numéro WhatsApp bientôt disponible », à 150 px d'écart : sous le bouton grisé, puis sous la ligne revendeur, grisée elle aussi. C'est ce que voient les visiteurs aujourd'hui | Sans numéro, masquer la ligne revendeur : c'est une action secondaire, et la mention du bloc d'achat suffit |
| m71 | Build · — | — (journal) | Une photo sans article (`XYZ-999`, signalée par `npm run photos`) est **quand même publiée**. Elle est copiée dans `dist/produits/` et listée dans `media.products` du paquet JS | Au build, ne garder dans `media.products` que les codes du catalogue, avec un avertissement `[dlec]` pour les autres. Ou faire refuser par `npm run photos` un code inconnu |
| m72 | Accueil, bouton pause de la vidéo · toutes | `c3-focus-pause-1440.jpg` | Le contour de focus (terre cuite, 2 px) se perd sur une vidéo de teinte voisine : sur la capture, rouge sur magenta | Double contour (blanc à l'intérieur, encre à l'extérieur), ou `outline-offset` sur un anneau blanc |
| m73 | En-tête · 1280 et plus | `c2-accueil-1440.jpg` | Le champ de recherche **rétrécit** sur grand écran : 224 px de 768 à 1279 px, mais 160 px au-delà (`xl:w-40`), pour laisser la place aux familles. C'est le contraire du principe « recherche bien en évidence » | Garder au moins 224 px, et réduire l'écart entre les liens de famille, ou ne montrer les familles qu'à partir de 1440 px |
| m74 | Cartes avec photo · toutes | — | Dans une carte, la photo a pour texte alternatif le nom de l'article, et le lien du titre le répète juste après. Un lecteur d'écran entend chaque nom deux fois (les dessins, eux, sont muets) | `alt=""` sur la photo des cartes ; garder l'`alt` sur le visuel principal de la fiche |
| m75 | `RETOURS.md` · — | — | Aucune case de la section 2026-12-10 n'est cochée, alors que la plupart des points sont traités | Cocher chaque point traité, avec la date et le commit. Laisser ouvert « Photos réelles » (accord de DLEC) et noter ce qui attend des données (badges Promo et Nouveau) |

Points ouverts du tour 6 : m58, m59 et m61 sont corrigés (validés dans `validation.md`, et le code le
confirme : « quel est le prix de : … ? Merci. »). m60 et m62 attendent le vrai catalogue. m62
disparaît pour tout article qui aura sa photo.

## Points de contrôle obligatoires

| Point | Résultat |
| --- | --- |
| Captures aux 5 largeurs, config. 1 et 2, plus les éléments de la config. 3 | **Fait** : 108 captures (liste en fin de rapport) |
| JS initial ≤ 200 Ko gzip | **Conforme** : `index-*.js` 147,4 Ko (config. 1), 148,0 Ko (2), 149,4 Ko (3) ; plus `motion-features` 27,7 Ko après le premier affichage ; transfert mesuré 175,4 à 177,4 Ko |
| Lighthouse mobile (accueil, catalogue, fiche ; config. 1 et 2) | **Conforme** : performance 95 à 97, accessibilité, bonnes pratiques et SEO à 100 (tableau ci-dessous) |
| Poids total de l'accueil (3 configurations, par type) | **Mesuré** (tableau ci-dessous) |
| WebP, `width` et `height` | **Conforme** : toutes les `<img>`, aux 5 largeurs, dans les 3 configurations ; Lighthouse `unsized-images` et `modern-image-formats` à 1 |
| `loading="lazy"` sous la ligne de flottaison | **Conforme**, mais trop large : la première rangée du catalogue, au-dessus de la ligne, est lazy aussi (m63) |
| `srcset` et `sizes` : le mobile charge la petite taille | **Cartes, familles, en-tête : conforme.** À 390 px de densité 1 : `accueil-480w`, `familles/*-400w`, `produits/*-400w`, `tiktok/*-320w`. À la densité 1,75 ou 2 : `accueil-800w` (18,8 Ko) et cartes en `-400w`. **Vignettes TikTok : non conforme** à la densité ≥ 1,5 (M12). À la densité 3, les cartes passent à `-800w` (39,7 Ko), ce qui est cohérent avec la densité |
| Photo d'accueil < 150 Ko et préchargée | **Conforme** : `accueil.webp` fait 57 466 octets ; préchargement avec `imagesrcset` et `imagesizes` identiques à l'`<img>`, sur l'accueil seulement (absent du catalogue, des fiches et de `404.html`) ; aucun double téléchargement en config. 2 |
| Photo d'article < 80 Ko | **Conforme** : le maximum est `GEM-001.webp`, 76 584 octets ; vignettes TikTok au plus 77 842 octets ; familles au plus 21 840 octets |
| Aucune 404 vers une photo | **Conforme** : 0 réponse 404 dans 2 672 requêtes servies (configurations 1 à 3). Sous `/AxelorERP/`, seules `/robots.txt` (racine, normal pour un site de projet GitHub Pages) et l'adresse volontairement inexistante renvoient 404 |
| `prefers-reduced-motion` | Bandeau arrêté (`animation-name: none`, bouton masqué) : **oui**. Pas de vidéo : **oui** (élément absent, 0 requête mp4). Pas de zoom : **non** (M13) |
| Vidéo : `preload="none"`, `poster`, pas de lecture avec `saveData`, en 2G ni avec « réduire les animations », bouton pause | **Conforme**. Mesures : `preload="none"`, `poster="/accueil/accueil-800w.webp"`, `muted`, `loop`, `playsinline` ; 0 requête mp4 avant l'événement `load`, lecture ensuite. `saveData` : vidéo absente, 0 requête mp4. `2g` et `slow-2g` : vidéo absente. `4g` : lecture. Bouton 44 × 44 px : « Mettre la vidéo en pause » → `paused=true` → « Lire la vidéo » |
| TikTok : 0 requête avant le clic, iframe au clic | **Conforme** : 0 requête vers un domaine TikTok après défilement de toute la page (5 largeurs). Au clic : `<iframe src="https://www.tiktok.com/player/v1/7300000000000000001?autoplay=1&rel=0" title="Vidéo TikTok : Déballage du réfrigérateur 300 L">`, focus sur l'iframe (aussi au clavier, avec Entrée) |
| Contraste AA des couleurs de famille | **Conforme**, mesuré (tableau ci-dessous) : minimum 4,99:1 |
| Inspiration appliquée en principes, sans copie | **Conforme** (section dédiée plus bas) |
| Sécurité | **Conforme** (section dédiée plus bas) |
| Console vide, axe à 0 violation | **Conforme** (sections dédiées plus bas) |
| Captures sans vraie photo de DLEC | **Conforme** : seules les images synthétiques « TEST » apparaissent |

## Poids de la page d'accueil

Transfert réel (gzip compris, cache désactivé), mesuré par le protocole de Chrome. « Chargement » :
4 s après `networkidle`, sans défilement. « Après défilement » : toute la page parcourue (images lazy
chargées). Valeurs en Ko (1 Ko = 1 000 octets).

**Format téléphone de Lighthouse (412 px, densité 1,75) :**

| Config. | Moment | **Total** | HTML | CSS | Police | JS | Images | Vidéo |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 — publiée | chargement = après défilement | **228,8** | 1,2 | 9,7 | 42,1 | 175,4 | 0,4 (favicon) | 0 |
| 2 — photos | chargement | **276,5** | 1,3 | 9,7 | 42,1 | 176,1 | 47,3 | 0 |
| 2 — photos | après défilement | **332,3** | 1,3 | 9,7 | 42,1 | 176,1 | 103,1 | 0 |
| 3 — complète | chargement | **413,2** | 1,3 | 9,7 | 42,1 | 177,4 | 47,3 | 135,4 (début de la vidéo) |
| 3 — complète | après défilement | **672,7** | 1,3 | 9,7 | 42,1 | 177,4 | 306,8 (dont TikTok 203,8) | 135,4 |

**Configuration 3 à 390 px, selon la densité de l'écran** (ici, la vidéo se télécharge en entier) :

| Densité | Chargement | Après défilement | Images après défilement | Vidéo |
| --- | --- | --- | --- | --- |
| 1 | 951,0 | 1 034,5 | 140,0 (vignettes `-320w`) | 663,9 (594 + plages relues) |
| 2 | 876,3 | **1 135,8** | 306,8 (vignettes 640w : M12) | 598,4 |
| 3 | 987,1 | **1 455,8** | 631,2 (en-tête 1200w + attente 800w, cartes 800w, vignettes 640w) | 594,1 |

**Ordinateur (1440 px, densité 1) :** config. 1 : 228,8 ; config. 2 : 276,5 au chargement, 341,0
après défilement ; config. 3 : 872,0 au chargement, 964,2 après défilement (dont vidéo 594,1).

Lecture : sans vidéo, l'accueil reste très léger (≤ 341 Ko, dont 52 % de JS). La vidéo multiplie
le poids par 2,5 à 3, et les vignettes TikTok sont la plus grosse dépense d'images (M12, m66).

## Lighthouse mobile

Serveur de type Vercel, gzip. Indice de performance de la machine : 1 675 à 1 758.

| Config. | Page | Perf. | A11y | BP | SEO | FCP | LCP | TBT | CLS | Poids |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | Accueil | **96** | 100 | 100 | 100 | 1,8 s | 2,2 s | 130 ms | 0 | 223 Kio |
| 1 | Catalogue | **96** | 100 | 100 | 100 | 1,8 s | 2,2 s | 130 ms | 0 | 223 Kio |
| 1 | Fiche VEL-001 | **97** | 100 | 100 | 100 | 1,8 s | 2,2 s | 70 ms | 0 | 223 Kio |
| 2 | Accueil (2 passages) | **95**, 95 | 100 | 100 | 100 | 1,9 / 1,8 s | 2,7 s | 90 / 100 ms | 0 | 333 / 341 Kio |
| 2 | Catalogue (2 passages) | **95**, 95 | 100 | 100 | 100 | 1,9 / 1,8 s | 2,7 / 2,6 s | 100 ms | 0 | 296 / 304 Kio |
| 2 | Fiche VEL-001 | **95** | 100 | 100 | 100 | 1,8 s | 2,5 s | 110 ms | 0 | 271 Kio |
| 3 | Accueil (avec vidéo) | **94** | 100 | 100 | 100 | 1,8 s | 2,8 s | 100 ms | 0 | 936 Ko (vidéo 594 Ko) |
| 3 | Catalogue | **96** | 100 | 100 | 100 | 1,8 s | 2,5 s | 90 ms | 0 | 305 Ko |
| 3 | Fiche VEL-001 | **96** | 100 | 100 | 100 | 1,8 s | 2,5 s | 110 ms | 0 | 279 Ko |
| 3 bis `/AxelorERP/` | Accueil | **93** | 100 | 100 | 100 | 1,9 s | 2,8 s | 110 ms | 0 | 875 Ko |
| 3 bis `/AxelorERP/` | Catalogue | **96** | 100 | 100 | 100 | 1,8 s | 2,5 s | 100 ms | 0 | 305 Ko |

Tous les seuils sont atteints (85 / 95 / 95 / 90). Avec les photos, le LCP gagne 0,3 à 0,5 s.
Éléments LCP mesurés à 412 px × 1,75 :

- accueil : la photo d'en-tête (`accueil-800w.webp`, eager, préchargée) ;
- fiche : `VEL-001-800w.webp` (eager) ;
- catalogue : `VEL-001-400w.webp` en **lazy** (m63).

## Parcours fonctionnel (configuration 3, numéro factice, 390 px)

| Étape | Résultat |
| --- | --- |
| Filtre « Vélos et pièces » | 2 articles, `?famille=VEL`. Correct |
| Recherche | « velo » 2, « frigo » 2, « tele » 1, « zzzz » 0 (état vide), « VEL-001 » 1 ; l'URL suit la frappe (`?q=`). Correct |
| Recherche de l'en-tête (1024 px) | « frigo » puis Entrée → `/catalogue?q=frigo`, 2 cartes, champ du catalogue prérempli. Correct |
| Ajout depuis les cartes | Le tiroir s'ouvre : « Votre panier (1 article) », puis « (2 articles) ». Correct |
| Fiche GEM-002, quantité 3 | Ajoutée ; dans le tiroir, + puis − sur la ligne, saisie 150 → 99. Correct |
| Rechargement | Le panier, le nom « Awa Test & Fils » et le quartier « Bastos #3 » sont conservés ; bouton « Ouvrir le panier, 101 articles, 23 853 000 FCFA ». Correct |
| Bandeau « À la une » | Lien vers `/catalogue?famille=GEM` (« Voir les articles ») : 3 cartes. Correct |
| Délai sur les cartes | 10 cartes : « Livré à Yaoundé sous 24 à 48 h ». GEM-002 (sur commande) : « Délai de livraison confirmé sur WhatsApp ». Fiche : « Livré à Yaoundé sous 24 à 48 h ; frais confirmés sur WhatsApp ». Correct, aucun délai inventé |
| Lien revendeur (fiche VEL-001) | `wa.me`, `target="_blank"`, `rel="noopener noreferrer"`, cible de 258 × 44 px. Message ci-dessous |
| Boutique de test piégée | 6 vidéos déclarées, 3 affichées. Rejetées avec un avertissement : n° 4 (adresse `example.com`), n° 5 (vignette `tiktok/9.webp` absente), n° 6 (`../secret.webp`). Acceptées : `/tiktok/2.webp` (barre initiale retirée) et l'adresse avec `?lang=fr` (lien réécrit sans paramètre) |
| Configuration publiée | Ni section TikTok, ni bandeau, ni délai, ni lien `wa.me`. Aucun « undefined », « NaN » ni « null », aux 5 largeurs et dans les 3 configurations |
| `VITE_BASE=/AxelorERP/` | Accueil, catalogue, fiches, panier : 0 message en console, toutes les images en `/AxelorERP/…`, vidéo `/AxelorERP/accueil/accueil.mp4`, préchargement correct, axe 0 violation, Lighthouse 93 / 96 |

Lien WhatsApp du panier :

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

Les calculs sont justes. `&`, `#`, les accents, les espaces fines et insécables, et les sauts de
ligne sont bien encodés.

Lien revendeur (fiche VEL-001) :

```
https://wa.me/237690000000?text=Bonjour%20DLEC%20Company%2C%20je%20suis%20revendeur.%0AArticle%20%3A%20V%C3%A9lo%20adulte%20(r%C3%A9f.%20VEL-001)%0APouvez-vous%20m%E2%80%99indiquer%20votre%20prix%20revendeur%20ou%20en%20lot%20%3F%0AQuantit%C3%A9%20envisag%C3%A9e%20%3A%20
```

```
Bonjour DLEC Company, je suis revendeur.
Article : Vélo adulte (réf. VEL-001)
Pouvez-vous m’indiquer votre prix revendeur ou en lot ?
Quantité envisagée : 
```

Le message est propre à cette demande : il cite l'article et son code, et la dernière ligne attend la
quantité. C'est juste.

## Contraste des couleurs de famille (mesuré)

Couleurs calculées par Chrome sur le site servi (config. 3, accueil, catalogue et fiche), fond
reconstitué en composant les calques. Formule WCAG 2.x.

| Élément | Paire la plus faible | Plage mesurée | Seuil |
| --- | --- | --- | --- |
| Pastilles du bandeau (texte teinté sur fond clair, 18 px gras) | MEU `rgb(86,106,28)` sur `rgb(231,236,211)` : **4,99:1** | 4,99 à 5,71 | 4,5 (3 pour un texte de cette taille) |
| Badge de famille des cartes (14 px, 600, sur blanc) | MEU : **6,04:1** | 6,04 à 7,11 | 4,5 |
| Nom de famille sur la tuile (encre, 25 px) | VEL : 14,02:1 | 14,02 à 14,44 | 4,5 |
| Nombre d'articles sur la tuile (`--ink-muted`, 14 px) | VEL : 6,11:1 | 6,11 à 6,30 | 4,5 |

Toutes les paires passent AA, et les valeurs concordent avec celles calculées dans
`inspiration.md` (6.2). axe signale `color-contrast` en « incomplet » sur 44 analyses : ce sont les
textes posés sur une image ou sur l'ombre de la pastille du bouton, qu'il ne peut pas trancher.
Aucun de ces cas n'est un texte de famille.

## Inspiration : principes repris, rien de copié

| Source | Principe repris | Constat |
| --- | --- | --- |
| apple.com | Un message par écran, de grandes zones calmes, révélation au défilement | En-tête « un titre, une phrase, un bouton, un visuel », sections espacées de 64 à 96 px, apparition douce. Bien transposé |
| nike.com | Grande image d'en-tête, rangée horizontale | Rangée « Notre sélection » avec accroche au doigt et boutons. Titre honnête (« Notre sélection », pas « Les plus demandés » sans données de ventes). Bien transposé, sauf l'amorce de 8 px à 1440 (m67) |
| oraimo.com | Prix visibles, bannière de mise en avant, mobile d'abord | Prix en gras de 16 à 18 px sous le nom ; bandeau « À la une » piloté par `boutique.json`, masqué quand il est vide. Aucun badge « Promo » ni « Nouveau » inventé. Bien transposé |
| ikea.com | Articles en situation, prix sous l'image | Prix toujours sous le visuel. « En situation » renvoyé aux consignes de prise de vue (accueil, familles) : à vérifier sur les vraies photos |
| amazon.com | Carte qui répond aux questions d'achat ; recherche en évidence | Famille, nom, prix, disponibilité et délai sur la carte ; champ de recherche dans l'en-tête dès 768 px. Il rétrécit à 1280 px (m73) |
| alibaba.com | Prix revendeur ou en lot | Lien et message dédiés sur la fiche. Bien transposé |

Aucune mise en page reproduite, aucun logo, aucun visuel ni texte de ces marques. Le seul « apple »
du paquet JS est la détection `applewebkit/` de la bibliothèque Motion. L'identité DLEC (sable,
terre cuite, Bricolage Grotesque, dessins au trait en repli) reste intacte.

## Sécurité

- `git ls-files | grep -iE '\.(webp|jpg|jpeg|png|mp4)$'` : `site_web/app/public/og-image.png`, et 140 fichiers sous `site_web/docs/captures/` (tours 1 à 6 et validation). Rien d'autre.
- `git check-ignore` confirme que ces chemins sont ignorés :
  - `site_web/photos_source/` (ligne 13 du `.gitignore`) ;
  - `app/public/produits/`, `familles/`, `accueil/` et `tiktok/` (lignes 16 à 19).
- JSON servi (paquet JS, 3 configurations) : les articles ne portent que `code`, `name`, `category`, `price`, `availability`, `description` et `slug`. Aucune clé de prix d'achat, de coût, de marge, de fournisseur ni de quantité.
- Aucun chemin local (`AppData`, `scratchpad`, nom d'utilisateur) dans le paquet. Le chemin de `DLEC_BOUTIQUE` n'apparaît que dans le journal du build.
- `config/boutique.json` est inchangé (`git status` propre en dehors des livrables).

## Console

**Aucun message** `error` ni `warning`, et aucune `pageerror` :

- sur toutes les pages, aux 5 largeurs, dans les 3 configurations et sous `/AxelorERP/` ;
- pendant le parcours fonctionnel, le clic TikTok, les contextes « réduire les animations », `saveData` et 2G, et le parcours au clavier.

Seuls événements réseau notés : des requêtes `Range` vers `accueil.mp4` interrompues par Chrome
(`net::ERR_ABORTED`) quand il change de plage ou quitte la page. C'est le fonctionnement normal du
lecteur vidéo, pas un message de console.

Journal du build de la config. 3 : avertissements voulus, provoqués par la boutique piégée.
Mot pour mot :

```
[dlec] Vidéo TikTok n° 4 ignorée : adresse invalide « https://example.com/video/1 » (attendu : https://www.tiktok.com/@compte/video/<numéro>).
[dlec] Vidéo TikTok n° 5 ignorée : la vignette public/tiktok/9.webp n’existe pas (lancer npm run photos).
[dlec] Vidéo TikTok n° 6 ignorée : vignette invalide : chemin dans public/, en .webp, sans « .. » (exemple : « tiktok/1.webp », produite par npm run photos).
[dlec] Boutique de test (DLEC_BOUTIQUE) : C:\Users\…\scratchpad\boutique.test.json
```

Les builds 1 et 2 n'affichent aucun avertissement. `npm run photos` signale, comme prévu, l'image
trop petite (`BEB-001.png fait 900×900 px`) et le code inconnu (`aucun article « XYZ-999 »`).

## Accessibilité

- **axe-core** (tags `wcag2a`, `wcag2aa`, `wcag21a`, `wcag21aa`, `wcag22aa`, `best-practice`) : **0 violation sur 90 analyses**.
  - Configurations : 1, 2, 3 et 3 bis.
  - Pages : accueil, catalogue, fiches VEL-001 et GEM-002, recherche vide, page 404, panier ouvert, et section TikTok après le clic (iframe exclue).
  - Contextes : 390 et 1440 px, et « réduire les animations » à 390 px.
- **Clavier** (accueil, config. 3, 1440 et 390 px), dans cet ordre :
  1. lien d'évitement, logo, navigation et recherche, panier ;
  2. « Voir le catalogue », « Commander sur WhatsApp » ;
  3. **pause vidéo**, puis **« Arrêter le défilement »** ;
  4. bandeau « À la une », les 6 tuiles, « Voir tout le catalogue » ;
  5. boutons de la rangée, puis nom et « Ajouter » de chaque carte ;
  6. compte TikTok, boutons de la rangée (absents à 1440 px, où tout tient), puis vignette et « Voir sur TikTok » pour chaque vidéo ;
  7. questions, contact, pied de page.

  Le focus est visible à chaque arrêt, même s'il est faible sur la vidéo (m72). Entrée sur une vignette lance le lecteur et y place le focus.
- **Cibles tactiles** : boutons de 44 à 48 px ; vignettes TikTok de 222 × 395 px ; lien revendeur de 44 px de haut. Les noms de carte (21 à 24 px de haut) sont des liens étirés sur toute la carte, et le champ de quantité est dans un sélecteur de 44 px : déjà admis aux tours précédents.
- **Débordement horizontal** : 0 px partout, dans les 3 configurations.

## Regard de directeur de création

- **Avec des photos, le site change de catégorie.** Les tuiles teintées, avec la photo en vignette arrondie, ont l'allure d'un vrai rayon de grand magasin. La rangée « Notre sélection » donne du mouvement sans bruit, et le bandeau sombre « À la une » donne une voix commerciale crédible. Le mélange de photos et de dessins (Meubles, Bébé) reste harmonieux, grâce au fond teinté commun.
- **Le bandeau défilant est la bonne idée la plus mal servie.** Sur ordinateur, il est discret et coloré. Sur téléphone, son bouton d'arrêt mange la moitié de la bande, et c'est la première chose qu'on voit sous le héros (M11).
- **« Vu sur TikTok »** : les vignettes verticales, le gros bouton de lecture et le lien de secours sont justes, et la promesse « se charge seulement quand vous appuyez » est tenue et dite. Il reste à l'alléger sur téléphone (M12), à équilibrer 3 vidéos sur 4 colonnes (m68) et à habiller l'attente du lecteur (m69).
- **L'en-tête photo** est calme et lisible, avec le titre toujours sur le sable. Mais un cadre qui passe du portrait (0,93) au panoramique (1,73) selon la largeur malmènera la vraie photo de la boutique (m64). C'est à régler avant que DLEC fournisse ses images.
- **Impression générale** : une vitrine moderne et professionnelle, rapide sans vidéo, au parcours de commande sans faute. Les trois majeurs sont localisés et se corrigent en peu de lignes : le bouton du bandeau, une taille de vignette avec son `sizes`, deux classes de mouvement.

## Captures

Toutes dans `site_web/docs/captures/tour-7/`, en JPEG. Images de test « TEST » seulement.

| Captures | Contenu |
| --- | --- |
| `c1-{accueil,catalogue,fiche,recherche-vide,panier}-{360,390,768,1024,1440}.jpg`, `c1-fiche-surcommande-{390,1440}.jpg` | Configuration publiée, pleine page (panier : écran du tiroir) |
| `c2-…` (mêmes noms) | Photos de test, sans vidéo |
| `c1-` et `c2-premier-ecran-{360,390,768,1440}.jpg` | Premier écran à l'ouverture |
| `c1-` et `c2-bandeau-{360,390,768,1440}.jpg` | Bandeau défilant et son bouton (M11) |
| `c1-` et `c2-selection-{360,390,768,1440}.jpg` | Rangée « Notre sélection » (m67 à 1440) |
| `c2-photo-accueil-{360,768,1024}.jpg` | Recadrage de la photo d'en-tête (m64) |
| `c3-accueil-{360,390,768,1024,1440}.jpg` | Configuration complète : vidéo, bandeau « À la une », TikTok, bloc WhatsApp |
| `c3-catalogue-{360,390,1440}.jpg`, `c3-fiche-{360,390,1440}.jpg`, `c3-fiche-achat-{360,390,1440}.jpg` | Délai sur les cartes, lien revendeur |
| `c3-bandeau-{390,1440}.jpg` | Bandeau « À la une » |
| `c3-tiktok-{390,1440}.jpg`, `c3-tiktok-clic-390.jpg` | Section TikTok, puis lecteur au clic (m68, m69) |
| `c3-video-1440.jpg`, `c3-focus-pause-1440.jpg` | Boucle vidéo et focus du bouton pause (m72) |
| `c3-focus-bandeau-1440.jpg`, `c3-focus-tiktok-{390,1440}.jpg` | Focus clavier |
| `c3-reduit-accueil-390.jpg` | « Réduire les animations » : bandeau immobile, pas de vidéo |
| `c3-panier-390.jpg` | Panier après rechargement (persistance) |
| `c3-entete-1024.jpg` | Recherche dans l'en-tête |

## Verdict

**À corriger.** Il n'y a aucun bloquant, mais il reste **3 majeurs** :

- **M11** : bouton du bandeau qui masque près de la moitié de la bande sur téléphone ;
- **M12** : vignettes TikTok servies en grande taille aux téléphones ;
- **M13** : zoom au survol non coupé avec « réduire les animations ».

Quatre notes sont aussi sous 8 : impact visuel, ergonomie mobile, performance et finition.

Les budgets sont tenus (JS de 175 à 177 Ko, Lighthouse de 93 à 97, 100 ailleurs), axe est à
0 violation, la console est vide, et la sécurité des photos est en place. Une fois M11 à M13
corrigés, m63, m64 et m70 sont les mineurs à traiter en priorité : m70 se voit aujourd'hui sur le
site publié, et m64 doit être réglé avant l'arrivée des vraies photos.
