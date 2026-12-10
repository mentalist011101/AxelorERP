# Critique du site vitrine DLEC — tour 1

Relecture du 7 décembre 2026, branche `site-web`, commit `35024fe`. Le site a été construit et servi
comme sur GitHub Pages, puis regardé avec les yeux d'un client exigeant. La référence est celle
d'`inspiration.md` : boutiques primées (Awwwards, CSSDA) et sites des grandes marques, variante A
« Latérite ».

## Méthode

- `npm ci`, puis `VITE_BASE=/AxelorERP/ npm run build` (tsc + vite) et `npm run lint` : réussis.
- Le build est servi par un petit serveur statique qui imite GitHub Pages : `dist` sous `/AxelorERP/`,
  `x` → `x.html`, et `404.html` avec le code 404 si rien ne correspond. Contrôle de `VITE_BASE=/`
  avec le même serveur, servi à la racine.
- État « WhatsApp renseigné » : un numéro factice (`+237 690 00 00 00`), des liens TikTok et Facebook,
  un téléphone, des horaires, une adresse et des frais de livraison ont été injectés dans
  `config/boutique.json` le temps d'un build. Le fichier d'origine a ensuite été restauré
  (`git diff` vide).
- Playwright 1.49 avec Chrome : captures pleine page à 360, 390, 768, 1024 et 1440 px, relevé de la
  console, du réseau, des débordements horizontaux et des cibles tactiles. Parcours fonctionnel
  scripté. axe-core (WCAG 2.0/2.1/2.2 A et AA, plus les bonnes pratiques) et parcours au clavier.
  Lighthouse 12 en mode mobile (Chrome sans interface).

## Notes

| Critère | Note | Justification |
| --- | --- | --- |
| Impact visuel | **6/10** | Propre et cohérent, mais l'accueil répète trois fois les six mêmes pictogrammes, il n'y a aucune photo, et chaque article d'une famille a le même dessin : on dirait une maquette soignée, pas une boutique primée. |
| Cohérence de la charte | **8/10** | Palette Latérite, typographies, rayons et accent réservé à la commande sont respectés. Restent de petits écarts : apostrophes droites et typographiques mélangées, double `aria-current`, rythme vertical irrégulier. |
| Ergonomie mobile | **6/10** | Le bandeau se casse sur 4 lignes à 360 px, les CTA du héros passent sur deux lignes à 1024 px, des unités restent orphelines (« 200 / L »), la puce active sort de l'écran, le placeholder est tronqué et des caractères se perdent quand on tape vite. |
| Parcours de commande | **6/10** | Panier, persistance et message WhatsApp sont corrects. En revanche, la barre collante commande toujours 1 article quelle que soit la quantité choisie, et la mention « sur commande » disparaît dans le panier et dans le message. |
| Performance | **9/10** | Lighthouse mobile 98 à 99. JavaScript initial de 134,5 Ko compressé (seuil : 200 Ko). CLS à 0. Un avertissement au build et 94 Kio de JavaScript inutilisé. |
| Accessibilité | **8/10** | axe ne relève aucune violation, Lighthouse donne 100, le clavier est complet, le focus est visible et piégé dans le tiroir. Mais le focus est perdu après « Retirer » et après Entrée dans la recherche, et le lien de retour de la fiche ne fait que 19 px de haut. |
| Finition | **6/10** | Mots orphelins, césure « Écrivez-/nous. », bouton sur deux lignes dans l'état « aucun résultat », étiquettes de mesure qui chevauchent les dessins, cuisinière dessinée comme un réfrigérateur. |

## Problèmes

Les captures sont dans `site_web/docs/captures/tour-1/`. Le préfixe `wa-` désigne le build avec le
numéro WhatsApp factice.

### Bloquants

Aucun.

### Majeurs

**M1. Illustrations trompeuses : chaque article reçoit le dessin de sa famille, même quand l'objet n'a rien à voir.**
- Pages : catalogue, accueil (« Notre sélection »), fiche (« Dans la même famille »). Toutes largeurs.
- Captures : `catalogue-360.png`, `catalogue-768.png`, `catalogue-1440.png`, `fiche-1024.png`.
- Constat :
  - « Chaîne de vélo » à 3 500 FCFA montre un vélo complet, à côté du « Vélo adulte » à 85 000 FCFA qui a exactement le même dessin ;
  - « Cuisinière 4 feux » montre un réfrigérateur, avec l'étiquette « 4 feux » collée dessus ;
  - « Enceinte Bluetooth » montre un téléviseur ;
  - « Lot de 6 assiettes » montre une marmite.

  Le client croit voir le mauvais produit, ou un vélo vendu 3 500 FCFA. Cela nuit directement à la confiance.
- Correction attendue : choisir l'illustration selon le type d'objet, au moyen d'un dictionnaire de mots-clés dans le nom (cuisinière, enceinte, assiette, chaîne ou pièce…), avec quelques dessins supplémentaires de la même main. À défaut, utiliser une tuile neutre (motif de famille sans objet, nom en grand) pour les articles qui ne correspondent pas à l'objet type. Ne jamais poser une étiquette de mesure sur un objet différent.

**M2. Accueil sans image forte : les six mêmes pictogrammes, trois fois de suite.**
- Page : accueil. Toutes largeurs.
- Captures : `accueil-390.png`, `accueil-1440.png`, `accueil-768.png`.
- Constat : la mosaïque du héros, la grille « Nos familles » et « Notre sélection » montrent les mêmes dessins au trait sur le même fond sable. La page paraît monotone et générique, loin des références d'`inspiration.md` (Cowboy, Veloretti, Le Creuset : visuel produit fort dès le premier écran). Aucune photo, alors que les instructions autorisent des photos libres de droits pour le héros et les familles.
- Correction attendue :
  - donner au héros un vrai visuel : une photo libre (Unsplash ou Pexels, créditée dans `credits.md`) d'un intérieur ou d'une scène de livraison, ou une composition illustrée nettement plus ambitieuse que la grille de tuiles ;
  - supprimer le doublon : soit la mosaïque du héros, soit les illustrations de « Nos familles », par exemple en remplaçant la mosaïque par une seule grande scène.

**M3. Bandeau d'information cassé à 360 px.**
- Page : toutes les pages. Largeur : 360 px.
- Capture : `accueil-360.png`, en haut.
- Constat : « Livraison à / Yaoundé · Paiement à la livraison ou Mobile / Money » s'affiche en deux colonnes de deux lignes, avec le point séparateur isolé au milieu. C'est la première chose que voit un client sur un petit Android, le cas le plus courant chez DLEC. `inspiration.md` demande une seule ligne.
- Correction attendue : une seule ligne à toutes les largeurs. Sous 400 px, utiliser un texte plus court (« Livraison à Yaoundé · Paiement à la livraison ») ou un seul message, avec `whitespace-nowrap`.

**M4. Les deux CTA du héros passent sur deux lignes à 1024 px.**
- Page : accueil. Largeur : 1024 px (tablette en paysage, petit portable).
- Capture : `accueil-1024.png`, héros.
- Constat : « Voir le / catalogue » et « Commander sur / WhatsApp » sont coupés en deux lignes dans leurs pilules. L'icône flotte et les boutons paraissent cassés. C'est l'action principale du site.
- Correction attendue : `whitespace-nowrap` sur tous les boutons. Entre 1024 et 1279 px, élargir la colonne de texte ou empiler les deux CTA.

**M5. La barre d'achat collante commande toujours 1 article, quelle que soit la quantité choisie.**
- Page : fiche article, mobile (sous 1024 px), avec un numéro WhatsApp renseigné.
- Capture : `wa-barre-collante-390.png`. La quantité 3 a été choisie dans le bloc d'achat, mais la barre affiche 185 000 FCFA.
- Constat, en décodant les deux liens :
  - bouton du bloc d'achat : `3 × 185 000 FCFA = 555 000 FCFA` ;
  - bouton de la barre collante : `1 × 185 000 FCFA = 185 000 FCFA`.

  Le client qui choisit sa quantité, fait défiler la page puis touche « Commander » envoie une commande fausse.
- Correction attendue : remonter l'état de quantité au niveau de `ProductPage` et le partager entre `BuyBox` et `StickyBuyBar`. La barre doit afficher et envoyer la quantité choisie et le total (« 3 × … »).

**M6. La recherche perd des caractères quand on tape vite sur un téléphone lent.**
- Page : catalogue. Toutes largeurs.
- Constat : mesuré avec le processeur ralenti ×4, comme le profil mobile de Lighthouse, et une frappe à 80 ms par touche (pouce rapide) :
  - « poussette enfant » devient « pusette enfant » ;
  - « réfrigérateur » devient « rfigrateur ».

  Au ralenti ×6, on obtient « puette enfant ». Même sans ralentissement, une frappe très rapide donne « rééreur ». Cause probable : la valeur du champ est contrôlée par l'URL (`setSearchParams`), qui se met à jour de façon asynchrone, si bien que des frappes sont écrasées par une valeur périmée.
- Correction attendue : garder la valeur du champ dans un état local (`useState`) et ne synchroniser l'URL qu'ensuite (anti-rebond d'environ 250 ms, ou `useDeferredValue` pour le filtrage). Ajouter un test Playwright qui tape « poussette enfant » avec `delay: 50`.

### Mineurs

| # | Page · largeur | Capture | Constat | Correction attendue |
| --- | --- | --- | --- | --- |
| m1 | Accueil · 360, 1440 | `accueil-360.png`, `accueil-1440.png` | Mots orphelins : « Yaoundé. » seul sur sa ligne (H1 à 360), « Company » seul (H2 « Pourquoi commander chez DLEC Company » à 1440), « prix. » seul (intro « Nos familles »), césure au trait d'union « Écrivez-/nous. » dans le bloc final à 1440 | `text-wrap: balance` sur les titres, `pretty` sur les paragraphes ; espace insécable dans « DLEC&nbsp;Company » ; `whitespace-nowrap` sur « Écrivez-nous » |
| m2 | Catalogue · 360 | `catalogue-360.png` | « Réfrigérateur 200 / L » et « Réfrigérateur 300 / L » : l'unité part seule à la ligne | Espace insécable entre le nombre et l'unité (L, pouces, feux) à l'affichage des noms |
| m3 | Catalogue · 360, 390 | `catalogue-360.png`, `catalogue-390.png` | Placeholder tronqué : « Vélo, réfrigérateur, marm » à 360 | Placeholder plus court (« Rechercher un article ») |
| m4 | Catalogue · 360, 390 | `catalogue-filtre-390.png` | En arrivant sur `?famille=GEM` ou `?famille=BEB` (depuis une carte de famille), la puce active est en partie ou entièrement hors de l'écran : on ne voit pas quelle famille est sélectionnée dans la barre | Au montage et à chaque changement, `scrollIntoView({ inline: 'center', block: 'nearest' })` sur la puce active |
| m5 | Recherche vide · 360, 390 | `recherche-vide-390.png` | « Vous ne trouvez pas ? Demandez-nous » s'affiche sur deux lignes dans une pilule, avec l'icône décalée | Libellé plus court (« Demander sur WhatsApp ») ou bouton pleine largeur, `whitespace-nowrap` |
| m6 | Cartes et fiche · toutes | `catalogue-1440.png`, `fiche-1024.png` | Les étiquettes « 200 L » et « 43 pouces » chevauchent la ligne de sol et le pied du dessin | Réserver une bande basse libre dans la tuile, ou placer l'étiquette en haut à gauche |
| m7 | Accueil, recherche vide · toutes (configuration vide) | `accueil-390.png`, `accueil-1440.png` | Sans numéro, le premier écran contient un bouton gris mort et une mention orange, répétés dans le bloc final et dans l'état « aucun résultat » : la page paraît inachevée | Masquer les boutons WhatsApp secondaires (héros, bloc final, recherche vide) quand le numéro est absent. Garder la version désactivée seulement sur la fiche et dans le panier, là où la commande est attendue. Les instructions autorisent « masqués ou désactivés » |
| m8 | Accueil · 390, 1024, 1440 | `accueil-390.png`, `accueil-1440.png` | Rythme vertical irrégulier : 130 à 200 px de vide entre certaines sections sur mobile (`inspiration.md` : 64 px), grand vide sous le héros à 1024 et 1440 | Écart unique entre sections (64 px sur mobile, 96 px sur desktop), sans cumuler les marges haute et basse |
| m9 | Accueil · 360, 390 | `accueil-390.png` | « Pourquoi commander » occupe environ 800 px en liste verticale (pastille, titre, une ligne, quatre fois) | Grille 2 × 2 compacte sur mobile, pictogramme à gauche du titre |
| m10 | Accueil · 768 | `accueil-768.png` | La mosaïque du héros est centrée (x de 128 à 640) alors que le texte est aligné à gauche à 24 px : deux axes d'alignement | Aligner la mosaïque sur la grille, à gauche et sur toute la largeur du contenu |
| m11 | Fiche · 390, 768 | `fiche-390.png`, `fiche-768.png` | La famille apparaît deux fois (lien de retour, puis méta). À 768, le visuel fait 540 px de haut et repousse le prix et le bloc d'achat sous la ligne de flottaison | Retirer la méta en double sur mobile ; limiter la hauteur du visuel (`max-h` de 60 vh) en tablette |
| m12 | Panier, message WhatsApp | `panier-390.png`, `wa-panier-390.png` | Le réfrigérateur 300 L « sur commande » n'a aucune mention dans la ligne du panier ni dans le message envoyé | Ajouter « Sur commande » sur la ligne du panier et « (sur commande) » dans la ligne du message |
| m13 | Panier · 360 × 740 | `panier-360.png` | Une ligne de panier fait environ 210 px et le pied du tiroir un tiers de l'écran : on ne voit que deux articles, et les champs nom et quartier sont invisibles sans défiler | Compacter la ligne (quantité et sous-total sur la même ligne, « Retirer » en icône avec libellé accessible) ; réduire le texte d'aide du pied |
| m14 | Panier · toutes | — | Après « Retirer », le focus clavier tombe sur `body` (mesuré : `document.activeElement` = BODY) | Déplacer le focus sur la ligne suivante, ou sur le titre du tiroir si le panier est vide |
| m15 | Catalogue · desktop | — | Entrée dans le champ de recherche appelle `blur()` : l'utilisateur au clavier perd sa position (focus sur BODY) | Ne retirer le focus que sur écran tactile (`matchMedia('(pointer: coarse)')`) |
| m16 | Fiche · 360 à 1440 | `fiche-390.png` | Le lien de retour « ‹ Gros électroménager » fait 133 × 19 px, et le fil d'Ariane desktop a la même hauteur : sous la cible de 44 px exigée | `min-h-11 inline-flex items-center` sur ces liens |
| m17 | En-tête · 1440 | — | Sur `catalogue?famille=VEL`, deux liens portent `aria-current="page"` (« Catalogue » et « Vélos et pièces ») et deux soulignements | Un seul lien courant : la famille quand un filtre est actif, sinon « Catalogue » |
| m18 | Toutes | — | Lighthouse `label-content-name-mismatch` sur le logo (`aria-label="DLEC Company, accueil"` alors que le texte visible est « DLEC » et « Company » sur deux éléments) | Supprimer l'`aria-label` et ajouter un `<span class="sr-only">, accueil</span>` |
| m19 | Toutes · Pages | — | Le lien du logo pointe vers `/AxelorERP`, sans barre finale : ouvert dans un nouvel onglet, il provoque une redirection 301 | Utiliser `import.meta.env.BASE_URL` tel quel (`/AxelorERP/`) |
| m20 | Build | — | Avertissement avec `VITE_BASE=/AxelorERP/` : `/AxelorERP/fonts/bricolage-grotesque-latin.woff2 referenced in /AxelorERP/fonts/bricolage-grotesque-latin.woff2 didn't resolve at build time, it will remain unchanged to be resolved at runtime`. Les instructions demandent zéro avertissement | Déclarer le `@font-face` dans la feuille CSS avec une URL relative, ou exclure ce chemin de la résolution (`%BASE_URL%` dans un `<link>` seulement) |
| m21 | Catalogue · toutes | `catalogue-filtre-390.png` | Après un défilement dans le catalogue, charger une autre adresse dans le même onglet (`catalogue?famille=GEM`) ouvre la page défilée à y = 1136 px : la capture montre directement le pied de page. `ScrollRestoration` réutilise la clé `default` de toute première entrée d'historique | `getKey={(location) => location.pathname + location.search}`, ou défilement en haut pour les chargements complets |
| m22 | Catalogue | — | Pas de tolérance aux synonymes ni aux fautes : « frigo » donne 0 et « refrigirateur » donne 0 (Baymard : 28 % des sites échouent ici) | Petite table de synonymes (frigo, télé, tv, gazinière…) et tolérance d'une faute pour les mots de plus de 5 lettres |
| m23 | Toutes | — | Apostrophes mélangées : droites (« d'un coup d'œil », « l'orthographe », « n'est plus ») et typographiques (« l’unité », « qu’à ») | Uniformiser sur ’ |
| m24 | Pied de page · 1440 | `accueil-1440.png` | Avec la configuration vide, « Nous trouver » ne contient que « Yaoundé » et la colonne centrale est vide : le pied de page paraît pauvre | Ajouter des liens utiles (Catalogue, Comment commander, Questions fréquentes) et la mention de paiement ; resserrer la grille |
| m25 | Accueil | `accueil-390.png` | Le chiffre de preuve « 11 articles » dessert la boutique : il dit au client que le choix est petit | Remplacer par une promesse (« Paiement à la livraison ») ou n'afficher le nombre qu'au-delà d'un seuil |
| m26 | Build | — | `dist/produits/LISEZMOI.md` est publié sur le site | L'exclure de `public/`, ou le placer hors du dossier servi |
| m27 | Performance | — | Lighthouse : 94 Kio de JavaScript inutilisé sur l'accueil | Facultatif : charger les pages catalogue et fiche à la demande (`lazy`) |

## Parcours fonctionnel (build `/AxelorERP/`, 390 px)

| Étape | Résultat |
| --- | --- |
| Filtre « Vélos et pièces » | 2 articles, URL `?famille=VEL`, `aria-pressed="true"` sur la puce. Correct |
| Recherche « velo », « REFRIGERATEUR », « vel-001 », « bebe », « 200 l » | 2, 2, 1, 1 et 1 résultats : insensible aux accents et à la casse. Correct. « frigo » et « refrigirateur » donnent 0 (m22) ; perte de caractères en frappe rapide (M6) |
| Tri | Ordre du catalogue, Prix croissant, Prix décroissant, Nom de A à Z. Prix croissant : Chaîne de vélo (3 500), Lot de 6 assiettes (6 000), Marmite (8 000), Chaise (12 000). Correct |
| Ajout depuis une carte | Le tiroir s'ouvre avec la confirmation persistante « « Vélo adulte » a été ajouté à votre panier. », badge à 1, sous-total dans le libellé du bouton. Correct |
| Fiche : quantité 3, ajout | « Total : 720 000 FCFA » affiché, puis « Déjà 3 dans votre panier » et bouton « Ajouter encore ». Correct |
| Panier : +, −, saisie 5, saisie 0, saisie 150 | La saisie 0 revient à 1 et la saisie 150 est limitée à 99. Correct |
| Retirer | La ligne disparaît, mais le focus est perdu (m14) |
| Rechargement | Panier, nom (« Awa Test & Fils ») et quartier (« Bastos #3 ») conservés (`localStorage` `dlec-panier-v1`). Correct |
| Configuration vide | Aucun lien `wa.me` dans la page, boutons `aria-disabled="true"` avec « Numéro WhatsApp bientôt disponible ». Aucun « undefined », « null » ni « NaN » dans le texte. Correct |
| Loupe de l'en-tête | Mène au catalogue, focus dans `#recherche`. Correct |
| Adresse inconnue | Code 404, « Page introuvable ». Article inconnu : « Cet article n'est plus au catalogue ». Correct |
| `VITE_BASE=/` | Accueil, catalogue, fiche, filtre, CTA, cartes et logo fonctionnent, police chargée, aucune erreur. Correct |
| Données servies | Le bundle ne contient que `code`, `name`, `category`, `price`, `availability`, `description` et `slug`. Aucun coût, marge, quantité ni fournisseur |

### Lien WhatsApp du panier (numéro factice)

```
https://wa.me/237690000000?text=Bonjour%20DLEC%20Company%2C%20je%20souhaite%20commander%20%3A%0A%0A%E2%80%A2%20V%C3%A9lo%20adulte%20(r%C3%A9f.%20VEL-001)%0A%20%202%20%C3%97%2085%E2%80%AF000%C2%A0FCFA%20%3D%20170%E2%80%AF000%C2%A0FCFA%0A%E2%80%A2%20R%C3%A9frig%C3%A9rateur%20300%20L%20(r%C3%A9f.%20GEM-002)%0A%20%2099%20%C3%97%20240%E2%80%AF000%C2%A0FCFA%20%3D%2023%E2%80%AF760%E2%80%AF000%C2%A0FCFA%0A%0ATotal%20%3A%2023%E2%80%AF930%E2%80%AF000%C2%A0FCFA%0A%0ANom%20%3A%20Awa%20Test%20%26%20Fils%0AQuartier%20%3A%20Bastos%20%233%0A%0AMerci%20de%20me%20confirmer%20la%20disponibilit%C3%A9%20et%20la%20livraison.
```

Message décodé :

```
Bonjour DLEC Company, je souhaite commander :

• Vélo adulte (réf. VEL-001)
  2 × 85 000 FCFA = 170 000 FCFA
• Réfrigérateur 300 L (réf. GEM-002)
  99 × 240 000 FCFA = 23 760 000 FCFA

Total : 23 930 000 FCFA

Nom : Awa Test & Fils
Quartier : Bastos #3

Merci de me confirmer la disponibilité et la livraison.
```

Le numéro est nettoyé (chiffres seuls), et `&`, `#`, les accents et les sauts de ligne sont bien
encodés. Le lien s'ouvre dans un nouvel onglet avec `target="_blank"` et `rel="noopener noreferrer"`.
Il manque la mention « sur commande » du réfrigérateur (m12). Le lien direct de la fiche donne
`1 × 85 000 FCFA = 85 000 FCFA` et `Total : 85 000 FCFA`, ce qui est correct. La barre collante, en
revanche, est fausse (M5).

## Console

Aucune erreur ni aucun avertissement sur les 25 captures (5 pages × 5 largeurs), dans les deux
configurations, ni pendant les parcours. Seuls messages relevés, mot pour mot, en ouvrant
volontairement une adresse inconnue (`/AxelorERP/nexistepas`, `/AxelorERP/article/XXX-999`) :

```
Failed to load resource: the server responded with a status of 404 (Not Found)
Failed to load resource: the server responded with a status of 404 (Not Found)
```

C'est le code 404 du document lui-même, attendu et identique sur GitHub Pages. Ce n'est pas un défaut.

Build : un avertissement Vite avec `VITE_BASE=/AxelorERP/` (m20). Aucun avertissement avec
`VITE_BASE=/`. `npm run lint` : aucune sortie.

## Accessibilité

- **axe-core** (tags `wcag2a`, `wcag2aa`, `wcag21a`, `wcag21aa`, `wcag22aa`, `best-practice`) sur
  l'accueil, le catalogue, une fiche « sur commande », la recherche vide, la page 404, le panier
  rempli et le panier vide, à 390 et 1440 px, dans les deux configurations : **0 violation**.
  « Incomplets » : `color-contrast` (1 à 8 nœuds par page), c'est-à-dire du texte posé sur des fonds
  composés (étiquettes de mesure sur les tuiles), qu'axe ne sait pas trancher. Les jetons ont été
  vérifiés dans `inspiration.md` et sont conformes.
- **Clavier** :
  - le lien d'évitement apparaît au premier Tab et fonctionne ;
  - l'ordre de tabulation est logique (logo, navigation, recherche, panier, CTA, familles, cartes puis « Ajouter », questions fréquentes, pied de page) ;
  - le focus est toujours visible (contour accent de 2 px, double anneau sur les boutons sombres) ;
  - le tiroir piège le focus (14 Tab et 14 Maj+Tab restent dedans), Échap le ferme et le focus revient sur le bouton d'origine ;
  - les questions fréquentes s'ouvrent avec Entrée.

  Défauts : m14, m15 et m16.
- **Cibles tactiles** : tous les boutons font au moins 44 px. Les liens étirés des cartes couvrent
  toute la carte. Exceptions : le lien de retour et le fil d'Ariane de la fiche (19 px), le nom de
  l'article dans le panier (lien de 22 px de haut).

## Lighthouse mobile (build `/AxelorERP/`, serveur local avec gzip)

| Page | Performance | Accessibilité | Bonnes pratiques | SEO | FCP | LCP | TBT | CLS |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Accueil | **98** | **100** | **100** | **100** | 1,6 s | 2,0 s | 110 ms | 0 |
| Catalogue | **98** | **100** | **100** | **100** | 1,6 s | 2,0 s | 80 ms | 0 |
| Fiche GEM-001 | **99** | **100** | **100** | **100** | 1,6 s | 2,0 s | 60 ms | 0 |

Tous les seuils sont atteints (85 / 95 / 95 / 90). Audits signalés : `unused-javascript` (94 Kio),
`uses-long-cache-ttl` (dépend du serveur), `label-content-name-mismatch` (m18, non pondéré).

À vérifier après le déploiement : `og:url` et `og:image` sont absents du build local, parce que
`SITE_URL` est vide hors CI. Le workflow les produit en principe (`GITHUB_ACTIONS`). Contrôler
l'aperçu d'un lien partagé dans WhatsApp une fois en ligne.

## Points forts à conserver

- Charte Latérite tenue : un seul accent, réservé au bouton de commande ; puces d'état avec
  pictogramme et libellé ; prix au format `85 000 FCFA` partout.
- Confirmation d'ajout persistante dans le tiroir, « Déjà 3 dans votre panier » et « Ajouter
  encore », conformes aux recommandations NN/g citées.
- Le panier vide propose les six familles ; la recherche vide propose d'effacer et de demander.
- Accessibilité technique et performance au-dessus des seuils dès le premier tour.

## Captures

Configuration vide (`boutique.json` d'origine), pages complètes :
`accueil-<l>.png`, `catalogue-<l>.png`, `fiche-<l>.png` (GEM-001), `panier-<l>.png` (tiroir ouvert
avec 3 lignes, capture de l'écran), `recherche-vide-<l>.png` (`?q=zzzz`), pour
`<l>` = 360, 390, 768, 1024 et 1440.

Compléments : `panier-vide-390.png`, `ajout-confirmation-390.png`, `catalogue-filtre-390.png`,
`404-390.png`.

Numéro WhatsApp factice : `wa-accueil-390.png`, `wa-accueil-1440.png`, `wa-fiche-390.png`,
`wa-fiche-1440.png`, `wa-panier-390.png`, `wa-panier-1440.png`, `wa-barre-collante-390.png`.

## Verdict

**À corriger.** Aucun bloquant, mais 6 majeurs (M1 à M6), et quatre notes sous 8 : impact visuel,
ergonomie mobile, parcours de commande et finition. Priorités du tour suivant, dans l'ordre :

1. M5 (quantité de la barre collante) ;
2. M6 (perte de caractères dans la recherche) ;
3. M3 et M4 (bandeau et CTA cassés) ;
4. M1 (illustrations trompeuses) ;
5. M2 (impact du héros) ;
6. puis m1, m2, m4, m7, m12 et m14.
