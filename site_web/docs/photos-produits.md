# Photos et vidéos du site

> **Accord de DLEC d'abord.** Tant que DLEC n'a pas confirmé par écrit que ses photos (page
> Facebook, prises en boutique) peuvent être publiées sur le site, **aucune photo ne doit partir
> sur GitHub**. Le dépôt est public. C'est pourquoi `site_web/photos_source/` et les dossiers
> produits par le script (`app/public/produits/`, `familles/`, `accueil/`, `tiktok/`) sont dans
> le `.gitignore`. Quand l'accord est donné, retirer les quatre lignes signalées dans le
> `.gitignore` (« retirer ces lignes quand DLEC a confirmé l'accord pour les photos »), puis
> commiter les fichiers de `app/public/`, jamais ceux de `photos_source/`. Noter la source dans
> `docs/credits.md`.

## Procédure en trois étapes

1. **Déposer** les photos brutes (JPEG, PNG ou WebP, n'importe quelle taille) dans
   `site_web/photos_source/` (créer le dossier), nommées ainsi :

   | Fichier déposé | Sert à | Produit dans `app/public/` |
   | --- | --- | --- |
   | `<code>.jpg`, par exemple `VEL-001.jpg` | la photo de l'article, d'après son **code Axelor** | `produits/VEL-001.webp` (1200 px), `-800w`, `-400w` : carré |
   | `famille-<CODE>.jpg`, par exemple `famille-VEL.jpg` | la tuile de la famille sur l'accueil | `familles/VEL.webp` (800 px), `-400w` : format 5:3 |
   | `accueil.jpg` | la grande image d'en-tête de l'accueil | `accueil/accueil.webp` (1200 px), `-800w`, `-480w` : format 4:3 |
   | `accueil.mp4` (facultatif) | une courte boucle vidéo muette par-dessus la photo d'accueil | `accueil/accueil.mp4`, copiée telle quelle |
   | `tiktok-<n>.jpg`, par exemple `tiktok-1.jpg` | la vignette d'une vidéo de « Vu sur TikTok » | `tiktok/1.webp` (640 px), `-320w` : format 9:16 |

   `.jpeg`, `.png` et `.webp` sont acceptés aussi. Le script ne supprime ni ne modifie rien dans
   `photos_source/`.

2. **Lancer** depuis `site_web/app/` :

   ```bash
   npm run photos
   ```

   Pour chaque photo, le script recadre au centre (à la proportion voulue), réduit sans jamais
   agrandir, et encode en WebP. Il baisse la qualité par paliers (82, 76, 70… jusqu'à 40) jusqu'à
   passer sous le plafond :

   - **moins de 80 Ko** par fichier pour les articles, les familles et les vignettes TikTok ;
   - **moins de 150 Ko** pour la photo d'accueil (la plus grande taille servie) ;
   - **moins de 1,5 Mo** pour la boucle `accueil.mp4`, qui n'est **jamais transcodée** : au-delà,
     elle est refusée, à raccourcir ou recompresser avant de la déposer.

   Le journal donne, pour chaque fichier, les sorties, leurs dimensions, leur poids en Ko et
   `OK` ou `ÉCHEC`. Exemple :

   ```
   OK    VEL-001.jpg → produits/VEL-001.webp (1200×1200, 69 Ko, qualité 70)
   OK    VEL-001.jpg → produits/VEL-001-800w.webp (800×800, 40 Ko, qualité 82)
   note : BEB-001.png fait 900×900 px, trop petite pour 1200 px de large (jamais agrandie).
   attention : aucun article « XYZ-999 » dans catalogue.sample.json (faute de frappe ?).
   ÉCHEC GEM-002.jpg → produits/GEM-002.webp : 255 Ko en qualité 40, plafond 80 Ko. Fichier non écrit.
   ```

   Un fichier en échec n'est pas écrit (le site utilise alors la plus grande taille réussie, ou
   le dessin) et la commande se termine avec un code d'erreur. Une photo très bruitée (prise en
   basse lumière) est la cause habituelle : reprendre la photo avec plus de lumière.

3. **Construire** : `npm run build` (ou pousser sur `site-web`, le déploiement reconstruit le
   site). Le build liste les photos présentes et lit leurs dimensions :

   ```
   [dlec] Visuels : 8 articles sur 11 avec photo ou dessin précis, 3 avec le motif de leur famille
   [dlec]   VEL-001 « Vélo adulte » → photo
   [dlec] Photo d’accueil : oui (3 tailles) ; boucle vidéo : aucune
   [dlec] Photos de familles : ELE, GEM, VAI, VEL
   ```

   Un article, une famille ou un accueil **sans photo garde son dessin** (ou son motif) : aucune
   requête n'est faite vers une photo absente.

## Ce que fait le site avec les photos

- WebP, `srcset` avec toutes les tailles et `sizes` selon la place de la photo : un téléphone
  télécharge la petite taille (400 px pour une carte), un grand écran la grande.
- `width` et `height` réels sur chaque `<img>` : la place est réservée, la page ne saute pas.
- `loading="lazy"` partout sauf la photo d'accueil et le visuel principal de la fiche.
- La photo d'accueil est **préchargée** (`<link rel="preload" as="image" imagesrcset imagesizes>`
  ajouté au build, sur l'accueil seulement, et seulement si la photo existe) et chargée en
  `fetchpriority="high"`.
- La boucle vidéo (`preload="none"`, muette, en boucle, la photo comme image d'attente) ne se
  lance que si l'utilisateur n'a demandé ni « réduire les animations » ni l'économie de données,
  et si sa connexion n'est pas en 2G ; un bouton permet de la mettre en pause.
- Les vignettes TikTok ne chargent rien de tiktok.com : le lecteur n'arrive qu'au clic.

## Consignes de prise de vue

**Articles** (`<code>.jpg`) : une photo par article, l'article seul.

- Fond homogène et clair (mur blanc, drap tendu, carton clair), sans objet autour.
- Cadrer **carré** ou laisser de la marge autour de l'article : le recadrage est centré, ce qui
  dépasse sur les côtés est coupé.
- Lumière du jour, sans contre-jour ; pas de flash direct (reflets sur l'électroménager).
- Article entier, de face ou de trois quarts, à hauteur d'œil.
- Au moins 1 200 × 1 200 px (tous les téléphones récents le font).

**Accueil et familles** (`accueil.jpg`, `famille-<CODE>.jpg`) : des articles **en situation**,
comme dans un catalogue d'ameublement (idée IKEA, principe seulement) :

- un salon avec le téléviseur et l'enceinte, une cuisine avec la cuisinière et la vaisselle, une
  chambre d'enfant avec la poussette, un vélo devant la boutique, ou la boutique elle-même ;
- format paysage, sujet au centre (le recadrage 4:3 ou 5:3 coupe les bords) ;
- sans personne reconnaissable sans son accord, sans logo de marque mis en avant.

**Boucle vidéo** (`accueil.mp4`) : 5 à 10 secondes, sans son, sans texte incrusté, qui boucle
proprement (même image au début et à la fin), compressée sous 1,5 Mo (720p suffit).

**Vignettes TikTok** (`tiktok-<n>.jpg`) : une image fixe de la vidéo (capture d'écran du début),
au format vertical. Déclarer ensuite la vidéo dans `config/boutique.json` → `tiktok_videos`
(voir `site_web/README.md`).

Uniquement des photos dont DLEC a les droits (prises par la boutique, ou libres de droits avec
leur source et leur licence notées dans `docs/credits.md`). Jamais de photo copiée sur un autre
site, ni de logo de marque.

Ce mode d'emploi est rangé dans `docs/` et non dans `public/`, pour ne pas être publié avec le
site.
