# Critique du site vitrine DLEC — tour 6 (dernier tour)

Relecture du 9 décembre 2026, branche `site-web`, commit `8e8c830` (« site: corrections du tour 5 »).
Le site a été construit, servi, puis regardé comme le ferait un client exigeant. La référence reste
`inspiration.md` : boutiques primées et sites des grandes marques, variante A « Latérite ».

**Contrainte externe prise en compte.** Il n'y a toujours aucune photo : Unsplash et Pexels sont
inaccessibles depuis cet environnement, et Luciano en a été informé. L'absence de photo n'est donc
pas comptée comme un défaut. Seule la direction illustrée est jugée.

C'est le sixième et dernier tour autorisé par la méthode (`INSTRUCTIONS.md`, section 4). Le rapport
sépare donc ce qu'il faut faire **avant la mise en ligne** de ce qui **peut attendre un retour de
Luciano** (dernière section).

## Méthode

- **Build et contrôles.** `npm ci`, puis `MSYS_NO_PATHCONV=1 VITE_BASE=/AxelorERP/ npm run build`. `npm run lint`, `npx tsc --noEmit` et `npm run test:types` passent **sans avertissement**. `test:types` affiche `[test:types] 87 cas réussis sur 87`. Deux builds successifs donnent le même hachage (`index-Dap21u0-.js`) : le build est reproductible.
- **Paquets compressés** (catalogue d'exemple) :

  | Paquet | Taille compressée | Tour 5 |
  | --- | --- | --- |
  | `index-*.js` (paquet initial) | **144,2 Ko** | 142,8 Ko |
  | `motion-features-*.js` (chargé après le premier affichage) | 27,7 Ko | 27,7 Ko |
  | Total | **171,9 Ko** (seuil : 200 Ko) | 170,5 Ko |

  Avec le catalogue de 119 articles, le paquet initial pèse 147,0 Ko : le JSON du catalogue est inclus, et le total reste sous 175 Ko.
- **Serveurs utilisés.**
  - Captures : `VITE_BASE=/AxelorERP/ npm run preview`.
  - Contrôles réseau et Lighthouse : un serveur statique qui imite GitHub Pages. Il sert `dist` sous `/AxelorERP/`, traduit `x` en `x.html`, renvoie `404.html` avec le code 404 et compresse en gzip.
  - Contrôle `VITE_BASE=/` : le même serveur, à la racine.
- **Configuration « WhatsApp renseigné ».** Le temps de deux builds (catalogue d'exemple, puis catalogue de 119 articles), `config/boutique.json` a reçu :
  - un numéro factice `+237 690 00 00 00` ;
  - les liens TikTok et Facebook ;
  - une adresse, des horaires et un texte de livraison.

  Le fichier a été **restauré** : `git diff` est vide.
- **Catalogues piégés**, copiés tour à tour dans `data/catalogue.json`, puis **supprimés**. `site_web/data/` ne contient plus que `catalogue.sample.json`.
  - Le catalogue de **99 articles** des tours 4 et 5, pour une comparaison à l'identique.
  - Le catalogue de **119 articles** du tour 5 : 78 articles y reçoivent le motif de leur famille, et 41 un dessin.
- **Outils.**
  - Playwright 1.49 avec Chrome : captures pleine page à 360, 390, 768, 1024 et 1440 px (accueil, catalogue, `?famille=GEM`, recherche vide, fiches GEM-002 et VEL-001, page 404, panier rempli), captures ×2 du héros, relevé de la console, des débordements et des cibles tactiles.
  - Parcours « Afficher plus », retour depuis une fiche, motifs partagés et ids en double, sur le catalogue de 119 articles.
  - Mesures sous réseau lent : latence 400 ms, 1,6 Mb/s.
  - axe-core, puis le parcours au clavier.
  - Lighthouse 12 en mode mobile.
- `site_web/app/` n'a pas été modifié.

## Notes

| Critère | Note | Justification |
| --- | --- | --- |
| Impact visuel | **8/10** | Le héros raconte une commande honnête et le disque sans rôle a disparu. Sur 119 articles, les motifs forment des familles variées et calmes. Mais une paire de tuiles « faïence » identiques subsiste (m60), et le motif agrandi sur la fiche perd son grain (m62). |
| Cohérence de la charte | **9/10** | Le trait reste unifié, l'accent ne sert qu'à commander, et l'ocre de la faïence est ramené vers le sable. Le bouton « Afficher plus » et « Demander le prix » reprennent le style contour existant. |
| Ergonomie mobile | **8/10** | Le catalogue est léger (741 nœuds), la navigation interne est instantanée sous réseau lent (140 à 205 ms), les cibles font 44 px ou plus et rien ne déborde. Défaut : à 360 et 390 px, avec un numéro, le bouton « Demander le prix » écrase son icône et colle son texte au bord (m58). |
| Parcours de commande | **9/10** | Filtre, recherche, tri, panier, persistance, barre collante et message WhatsApp sont justes. « Afficher plus » garde le compte au retour d'une fiche et revient à 24 au changement de filtre. Le message de « Demander le prix » ne demande pas le prix (m59). |
| Performance | **9/10** | Catalogue de 119 articles : **94 à 96** (93 à 96 pour 99 articles), contre 73 à 85 au tour 5. Les pages du catalogue d'exemple obtiennent 96 à 97. Un passage isolé à 79 sur l'accueil, non reproduit (96 et 97 ensuite). |
| Accessibilité | **9/10** | axe : 0 violation dans toutes les configurations, y compris après « Afficher plus ». Lighthouse 100 partout. Clavier complet, focus visible, focus placé sur le premier article ajouté, progression annoncée. |
| Finition | **8/10** | Bulles calées avec 16 px de marge aux 5 largeurs, plus de disque, motifs sans id en double. Restent le bouton « Demander le prix » à 360 et 390 px (m58) et quelques réglages de motif (m60, m62). |

## État des points du tour 5

Vérifié sur le site construit.

| Point | État | Constat au tour 6 |
| --- | --- | --- |
| **M10** Catalogue lent sur un catalogue réaliste | **Corrigé** | **Lighthouse mobile, page catalogue : 94, 94, 96, 96 sur 119 articles** (TBT 140 à 200 ms), **91, 93, 96 sur 99 articles** (TBT 150 à 270 ms). Au tour 5 : 73 à 82 et 84 à 85. Le seuil de 85 est franchi largement ; l'objectif « ≥ 90 et TBT ≤ 200 ms sur 119 articles » est atteint. Le DOM de la page passe de **7 466 à 741 nœuds**, et à **2 822** quand les 119 articles sont tous affichés (motifs partagés : 3 nœuds par tuile au lieu de 90 à 150). Le paquet unique est conservé, et la navigation reste instantanée : accueil → catalogue en 153 à 203 ms, carte → fiche en 140 à 155 ms sous réseau lent. **Afficher plus** : 24 cartes au départ, « 24 sur 119 articles », bouton « Afficher 24 articles de plus » décrit par la progression (`aria-describedby`). Après le clic : 48 cartes, focus sur « Câble HDMI pour TV » (25ᵉ carte), annonce « 48 sur 119 articles affichés ». Ensuite 72, 96 (« Afficher 23 articles de plus »), puis 119, et le bouton disparaît (« 119 sur 119 articles »). Filtre GEM : 23 cartes, pas de bouton ; retour à « Tout » : 24 ; tri changé : 24 ; recherche « velo » : 24 et bouton présent ; recherche effacée : 24. **Retour d'une fiche** : 48 cartes affichées, clic sur la 41ᵉ (« Plante artificielle »), puis « Précédent » : 48 cartes conservées, et le défilement revient exactement (7 921 px → 7 921 px). **Motifs partagés** : un seul SVG de définitions (8 formes, 4 voiles), monté une fois pour tout le site. Sur 6 pages contrôlées, avec le catalogue complet et avec le tiroir ouvert : **0 id en double**, 0 `<use>` non résolu, 0 `<use>` vide. Rendu correct dans la grille (planche des 78 motifs, `test-motifs-119.jpg`), sur la fiche (`test-fiche-motif-1440.png`, `test-fiche-motif-390.png`) et dans le tiroir du panier (`test-panier-motif-390.png`) |
| m53 Promesse « livraison demain » | **Corrigé** | À 1024 et 1440 px : « Vous livrez dans mon quartier ? » / « Oui, nous livrons à Yaoundé. ». Si la ville est vide : « Je peux payer à la livraison ? » / « Oui, ou par Mobile Money. ». Rien qui ne soit déjà dans le bandeau. Le disque pâle est retiré (`heros-scene-1024.png`, `heros-scene-1440.png`) |
| m54 Faïence identique sur une rangée | **Corrigé, avec un reste** | Six variantes : points ou fleurs, droite ou à 45°, trois échelles, voile déplacé. La rangée « Plateau de service, Set de couverts, Passoire, Planche à découper » montre maintenant 4 tuiles différentes, et l'ocre est désaturé vers le sable (`test-catalogue-vaisselle-1440.jpg`). Il reste une paire identique côte à côte dans une autre rangée : voir m60 |
| m55 Deux résidus de reconnaissance | **Corrigé** | Journal du build : « Congélateur droit 250 L » → motif de la famille, « Verre mesureur 1 L » → motif de la famille. Non-régression : « Congélateur coffre 250 L » → congélateur, « Verres à vin (lot de 6) » → verres. 8 cas ajoutés, 87 sur 87 |
| m56 Bulle collée au bord à 360 et 390 px | **Corrigé** | Marge sous la dernière bulle : **16 px aux 5 largeurs** (mesuré), aucune bulle coupée en haut (`heros-scene-360.png`) |
| m57 Carte « Prix sur demande » sans action | **Corrigé, avec deux défauts** | La carte « Bouilloire électrique 1,7 L » propose « Demander le prix », à la place et à la hauteur (44 px) de « Ajouter ». Sans numéro, c'est un lien vers la fiche ; avec numéro, un lien `wa.me` en `target="_blank"` et `rel="noopener noreferrer"`. Mais à 360 et 390 px, le bouton est trop étroit pour son icône (m58), et le message envoyé ne parle pas de prix (m59) |

**Bilan : M10 et les 5 mineurs sont corrigés. La correction de m57 laisse deux petits défauts, et
celle de m54 un reste (m58 à m60). Aucune régression constatée.**

## Problèmes

Les captures sont dans `site_web/docs/captures/tour-6/`. Le préfixe `test-` désigne le catalogue de
119 articles, et `wa-` le build avec le numéro factice.

### Bloquants

Aucun.

### Majeurs

Aucun.

### Mineurs

| # | Page · largeur | Capture | Constat | Correction attendue |
| --- | --- | --- | --- | --- |
| m58 | Catalogue, carte d'un article « Prix sur demande », numéro renseigné · 360, 390 | `wa-demander-prix-360.png` | **Le bouton est trop étroit pour son contenu.** Il mesure 132 px à 360 et 147 px à 390. L'icône de bulle y est écrasée à **0 px de large** (16 px à 768 px et au-delà), et le texte se décale : 15 px de marge à gauche, **7 px à droite** à 360 px (23 et 15 px à 390 px). « Prix » touche presque le contour, alors que les boutons « Ajouter » voisins sont centrés. C'est la largeur de la majorité des clients, et le défaut apparaîtra dès que Luciano renseignera le numéro | Donner `shrink-0` à l'icône et la masquer sous `sm` (comme le texte tient seul, centré, sans numéro : 11 px de chaque côté à 360 px). Ou réduire le retrait horizontal du bouton `sm` à 12 px |
| m59 | Catalogue et fiche, article « Prix sur demande », numéro renseigné · toutes | — (lien décodé ci-dessous) | **Le bouton dit « Demander le prix », mais le message ne le demande pas** : « Bonjour DLEC Company, je cherche : Bouilloire électrique 1,7 L (réf. VAI-103). Pouvez-vous me renseigner ? ». C'est la phrase de la recherche sans résultat, réutilisée. Le client doit réécrire sa question, et la boutique doit deviner ce qu'on lui demande | Un message propre à ce bouton : « Bonjour DLEC Company, quel est le prix de : Bouilloire électrique 1,7 L (réf. VAI-103) ? Merci. » |
| m60 | Catalogue, famille Vaisselle · 1440 (vrai catalogue) | `test-catalogue-vaisselle-1440.jpg` (2ᵉ rangée) | « Égouttoir à vaisselle » (VAI-105) et « Verre doseur 500 ml » (VAI-228) sont **côte à côte avec exactement la même tuile** : fleurs, droite, grande échelle. La variante dépend du code, et seuls deux codes **consécutifs** sont garantis différents. Or deux voisins dans la grille ont rarement des codes consécutifs dans un vrai export Axelor | Choisir la variante d'après le **rang dans la liste affichée** (rang modulo 6 pour la faïence, modulo 8 pour les autres), ou décaler d'un cran quand la carte précédente a la même variante |
| m61 | Catalogue filtré · toutes (vrai catalogue) | `test-catalogue-velos-1024.jpg` (bas) | Une famille de 28 articles affiche 24 cartes puis « Afficher 4 articles de plus ». Un clic pour une demi-rangée paraît avare : le catalogue de la famille tenait presque en entier | Si le reste est petit (8 articles ou moins), tout afficher d'emblée. Le seuil de 24 garde son effet sur la performance (32 cartes au plus) |
| m62 | Fiche d'un article à motif · 1440, et 390 dans une moindre mesure | `test-fiche-motif-1440.png`, `test-fiche-motif-390.png` | Le motif est dessiné pour une tuile de 120 unités, puis agrandi avec le visuel : sur la fiche, il est **4 à 5 fois plus gros** que sur la carte. La faïence devient quatre pétales géants qui ressemblent à du carrelage, et les plaques de l'électroménager se lisent comme des **faces de dés**. Le visuel principal de la fiche, le plus regardé, est le moins réussi des motifs | Sur la fiche, garder la taille du motif de la carte : la faire répéter (2 × 2 ou 3 × 3), ou fixer l'échelle en pixels plutôt qu'en fraction du cadre. À voir avec Luciano si ce visuel doit au contraire céder la place à un simple aplat avec le nom de la famille |

## Parcours fonctionnel (build `/AxelorERP/` avec numéro factice, 390 px)

| Étape | Résultat |
| --- | --- |
| Filtre « Vélos et pièces » | 2 articles, URL `?famille=VEL`, `aria-pressed="true"`. Correct |
| Recherche | « velo » 2, « REFRIGERATEUR » 2, « frigo » 2, « refrigirateur » 2, « tele » 1, « tv » 1, « gaziniere » 1, « assiette » 1, « bebe » 1, « 200 l » 1, « chaine » 1, « pousette » 1, « enceinte bluetooth » 1. « vel-001 », « VEL-001 », « vel 001 » et « gem-002 » donnent 1 article. « refregirateur » et « velo enfant » donnent 0. L'URL suit la frappe. Identique au tour 5 |
| Tri | Prix croissant : Chaîne de vélo, Lot de 6 assiettes, Marmite 10 L, Chaise. Correct |
| Ajout depuis une carte | Le tiroir s'ouvre avec « « Vélo adulte » a été ajouté à votre panier. ». Correct |
| Fiche GEM-002, quantité 3 | « Total : 720 000 FCFA ». Le bloc d'achat et la barre collante envoient le même message. Après l'ajout : « Déjà 3 dans votre panier », puis « Ajouter encore ». Correct |
| Panier : +, −, saisie 0, 150 | La saisie 0 revient à 1, et 150 est limitée à 99. Correct |
| Rechargement | Les lignes, le nom « Awa Test & Fils » et le quartier « Bastos #3 » sont conservés (`dlec-panier-v1`). Le bouton du panier s'annonce « Ouvrir le panier, 103 articles, 1 597 000 FCFA ». Correct |
| Retirer | Le focus passe au « Retirer » suivant, puis au titre « Votre panier » quand le panier est vide. Correct |
| Recherche vide | « Effacer la recherche » et « Demander sur WhatsApp », de 48 px. Correct |
| Afficher plus, retour d'une fiche (119 articles) | Voir M10 ci-dessus. Correct |
| « Demander le prix » (119 articles) | Sans numéro : lien vers `/AxelorERP/article/VAI-103`. Avec numéro : lien `wa.me`, 44 px. Message : voir m59 |
| Configuration vide | Aucun lien `wa.me`. Fiche et panier en `aria-disabled`, avec « Numéro WhatsApp bientôt disponible ». Aucun « undefined », « null » ni « NaN », à aucune largeur |
| `VITE_BASE=/` | Accueil, catalogue, `?famille=GEM`, fiche ELE-001, CTA (→ `/catalogue`) et carte (→ `/article/VEL-001`) fonctionnent. Police chargée, liens en `/…`, aucune erreur, aucune réponse 4xx. Lighthouse accueil : 96 / 100 / 100 / 100 |

### Lien WhatsApp du panier (numéro factice)

```
https://wa.me/237690000000?text=Bonjour%20DLEC%20Company%2C%20je%20souhaite%20commander%20%3A%0A%0A%E2%80%A2%20V%C3%A9lo%20adulte%20(r%C3%A9f.%20VEL-001)%0A%20%201%20%C3%97%2085%E2%80%AF000%C2%A0FCFA%20%3D%2085%E2%80%AF000%C2%A0FCFA%0A%E2%80%A2%20R%C3%A9frig%C3%A9rateur%20300%20L%20(r%C3%A9f.%20GEM-002%2C%20sur%20commande)%0A%20%203%20%C3%97%20240%E2%80%AF000%C2%A0FCFA%20%3D%20720%E2%80%AF000%C2%A0FCFA%0A%E2%80%A2%20Marmite%2010%20L%20(r%C3%A9f.%20VAI-001)%0A%20%2099%20%C3%97%208%E2%80%AF000%C2%A0FCFA%20%3D%20792%E2%80%AF000%C2%A0FCFA%0A%0ATotal%20%3A%201%E2%80%AF597%E2%80%AF000%C2%A0FCFA%0A%0ANom%20%3A%20Awa%20Test%20%26%20Fils%0AQuartier%20%3A%20Bastos%20%233%0A%0AMerci%20de%20me%20confirmer%20la%20disponibilit%C3%A9%20et%20la%20livraison.
```

Message décodé :

```
Bonjour DLEC Company, je souhaite commander :

• Vélo adulte (réf. VEL-001)
  1 × 85 000 FCFA = 85 000 FCFA
• Réfrigérateur 300 L (réf. GEM-002, sur commande)
  3 × 240 000 FCFA = 720 000 FCFA
• Marmite 10 L (réf. VAI-001)
  99 × 8 000 FCFA = 792 000 FCFA

Total : 1 597 000 FCFA

Nom : Awa Test & Fils
Quartier : Bastos #3

Merci de me confirmer la disponibilité et la livraison.
```

Les calculs sont justes. Sont bien encodés : `&`, `#`, les accents, les espaces insécables et fines,
et les sauts de ligne. Le lien porte `target="_blank"` et `rel="noopener noreferrer"`.

Message de « Demander le prix » (carte et fiche VAI-103), décodé :

```
Bonjour DLEC Company, je cherche : Bouilloire électrique 1,7 L (réf. VAI-103). Pouvez-vous me renseigner ?
```

## Console

**Aucun message** de type `error` ou `warning`, ni aucune `pageerror`, sur toutes les pages servies
par `npm run preview` et aux 5 largeurs. Cela couvre aussi :

- le panier rempli aux 5 largeurs ;
- le parcours fonctionnel complet ;
- le parcours « Afficher plus » et le retour d'une fiche ;
- les captures des catalogues piégés ;
- les deux builds avec numéro factice ;
- le contrôle `VITE_BASE=/` ;
- la navigation sous réseau lent.

Seule exception, attendue : sur le serveur qui imite GitHub Pages, l'adresse inexistante
`/AxelorERP/inexistant` renvoie la page 404 avec le code 404, et Chrome l'écrit mot pour mot :

```
Failed to load resource: the server responded with a status of 404 (Not Found)
```

C'est le comportement normal de GitHub Pages pour une adresse inconnue. Ce n'est pas un défaut du
site.

Le build, `npm run lint`, `tsc --noEmit` et `npm run test:types` ne produisent aucun avertissement.
Aucun débordement horizontal, à aucune largeur. Les 30 tuiles de familles et la scène du héros
passent leurs contrôles de chevauchement aux 5 largeurs.

## Accessibilité

- **axe-core** (tags `wcag2a`, `wcag2aa`, `wcag21a`, `wcag21aa`, `wcag22aa`, `best-practice`) : **0 violation**.
  - Pages contrôlées : accueil, catalogue, fiche GEM-003, recherche vide et 404 (à 390 et 1440 px) ; catalogue, `?famille=VAI`, fiches VAI-103 et VAI-105 et accueil (119 articles, avec et sans numéro), **après un clic sur « Afficher plus »** ; panier rempli.
  - Configurations : preview vide, numéro factice, catalogue de 119 articles.
- **Clavier** :
  - le lien d'évitement mène au contenu (premier arrêt : « Voir le catalogue ») ;
  - l'ordre de tabulation est logique (logo, navigation, recherche, panier, CTA, tuiles, sélection, questions, bloc WhatsApp, réseaux, pied de page) ;
  - le focus est visible partout (2 px, accent, encre ou `--accent-on-dark` selon le fond) ;
  - « Afficher plus » au clavier (Entrée) : le focus passe au lien du **premier article ajouté**, avec son contour d'accent (`test-afficher-plus-focus-390.png`) ;
  - le tiroir garde le focus pendant 12 tabulations, Échap le ferme et le focus revient sur « Ajouter Marmite 10 L au panier » ;
  - Entrée dans la recherche garde le focus, et Entrée ouvre les questions fréquentes.
- **Cibles tactiles** : boutons de 44 à 48 px, y compris « Afficher plus » et « Demander le prix » ; noms de cartes en liens étirés sur toute la carte ; champ de quantité dans un sélecteur de 44 px.

## Lighthouse mobile

Indice de performance de la machine : 1 035 à 1 738 pendant les passages.

**Catalogue d'exemple (11 articles), le site tel qu'il sera publié aujourd'hui :**

| Page | Serveur | Performance | Accessibilité | Bonnes pratiques | SEO | FCP | LCP | TBT | CLS |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Accueil | `npm run preview` | **96** | **100** | **100** | **100** | 1,8 s | 2,2 s | 130 ms | 0 |
| Catalogue | `npm run preview` | **97** | **100** | **100** | **100** | 1,8 s | 2,2 s | 120 ms | 0 |
| Fiche GEM-003 | `npm run preview` | **97** | **100** | **100** | **100** | 1,8 s | 2,2 s | 100 ms | 0 |
| Accueil (3 passages) | type Pages, gzip | **79**, 97, 96 | **100** | **100** | **100** | 2,7 / 1,8 / 1,8 s | 2,7 / 2,2 / 2,2 s | 540 / 120 / 160 ms | 0 |
| Catalogue | type Pages, gzip | **97** | **100** | **100** | **100** | 1,8 s | 2,2 s | 100 ms | 0 |
| Fiche GEM-003 (2 passages) | type Pages, gzip | **93**, 97 | **100** | **100** | **100** | 1,8 s | 2,2 s | 230 / 80 ms | 0 |
| Accueil, `VITE_BASE=/` | type Pages, gzip | **96** | **100** | **100** | **100** | 1,8 s | 2,2 s | 130 ms | 0 |

Le passage à 79 sur l'accueil est isolé : FCP retardé à 2,7 s pendant une pointe de charge de la
machine, non reproduit sur les deux passages suivants (97 et 96), ni sur le preview (96). La page
n'a pas changé depuis le tour 5 (97).

**Catalogue de 119 articles (serveur type Pages, gzip) :**

| Page | Performance | A11y / BP / SEO | TBT | Nœuds |
| --- | --- | --- | --- | --- |
| Accueil | 95 | 100 / 100 / 100 | 180 ms | 700 |
| Fiche VAI-105 (motif) | 97 | 100 / 100 / 100 | 80 ms | 303 |
| Catalogue `?famille=VEL` (28 articles) | 95 | 100 / 100 / 100 | 190 ms | 704 |
| **Catalogue complet** (4 passages) | **94 / 94 / 96 / 96** | 100 / 100 / 100 | 200 / 200 / 140 / 160 ms | 741 |

**Comparaison sur le même catalogue de 99 articles (page catalogue) :**

| Build | Passages | TBT | Nœuds |
| --- | --- | --- | --- |
| Tour 4 (pages à la demande) | 96, 97, 97, 96 | 100 à 140 ms | 4 554 |
| Tour 5 (paquet unique) | 85, 84, 84, 85, 85 | 500 à 560 ms | 6 132 |
| **Tour 6** (paquet unique, 24 cartes, motifs partagés) | **91, 93, 96** | 150 à 270 ms | 741 |

Tous les seuils sont atteints (85 / 95 / 95 / 90), avec le catalogue d'exemple comme avec un
catalogue réaliste. Le JavaScript initial pèse 144 à 147 Ko compressés, sous le seuil de 200 Ko.

## Regard de directeur de création sur les nouveautés

- **Afficher plus.** Exécution soignée et sobre, dans l'esprit du « Load more » de Muuto : une ligne de progression discrète, un bouton contour centré, aucun effet superflu. Le retour d'une fiche, qui est le vrai test d'un catalogue paginé, est irréprochable : mêmes cartes, même position. Seul bémol, le bouton qui propose « 4 articles de plus » (m61).
- **Motifs partagés.** L'allègement ne se voit pas, et c'est le meilleur compliment : la planche des 78 motifs est identique en qualité à celle du tour 5. La faïence à fleurs apporte une vraie seconde voix à la vaisselle ; l'ocre désaturé l'accorde enfin au sable des dessins. Mais deux tuiles jumelles côte à côte (m60) et le motif agrandi sur la fiche (m62) rappellent que ces visuels restent des remplaçants.
- **Héros.** La conversation est maintenant crédible et ne promet rien. Le coin supérieur gauche de la scène, libéré du disque, est un vide assumé qui laisse respirer le téléphone. La réponse « Oui, nous livrons à Yaoundé. » à une question sur le quartier est un peu évasive, mais juste.
- **Demander le prix.** Bonne idée, qui donne une action à chaque carte. Il reste à l'ajuster aux petits écrans et à son message (m58, m59).
- **Impression générale.** Boutique sobre, chaleureuse et crédible, rapide même avec un vrai catalogue, avec un parcours de commande sans faute. Le site est au niveau d'une vitrine professionnelle. Ce qui reste relève de la finition.

## Avant la mise en ligne, et ce qui peut attendre Luciano

**À faire avant la mise en ligne** (petites corrections, sans risque, une heure de travail au plus) :

1. **m58** : icône de « Demander le prix » en `shrink-0`, masquée sous `sm` ; texte centré à 360 et 390 px. Le défaut apparaîtra dès que le numéro WhatsApp sera renseigné.
2. **m59** : un message propre au bouton « Demander le prix » (« quel est le prix de… »).

Aucun de ces deux points ne bloque la validation : ils ne se voient qu'avec un numéro renseigné et
un article sans prix.

**Peut attendre un retour de Luciano** :

- **m60**, **m61**, **m62** : réglages de motif et de pagination, à juger sur le vrai catalogue.
- **Photos produits** : contrainte externe connue. L'emplacement `public/produits/<code>.webp` est prêt.
- **Noms commençant par une marque** : « Samsung Smart TV 43 pouces » reçoit le motif, pas le téléviseur (choix prudent : jamais un objet faux). Si le vrai export Axelor préfixe souvent les noms par une marque, ajouter une liste de marques à ignorer. Le journal du build (`[dlec] … → motif de la famille`) permet de le vérifier en une lecture.
- **Champs vides de `boutique.json`** : numéro WhatsApp, TikTok, Facebook, adresse, horaires, livraison. Le site reste propre sans eux. Une fois `livraison` rempli, le troisième échange du héros pourrait reprendre ce texte.

## Captures

| Capture | Contenu |
| --- | --- |
| `accueil-360.png`, `accueil-768.png`, `accueil-1440.png` | Accueil complet, configuration vide, `npm run preview` |
| `heros-scene-360.png` | Scène ×2 à 360 px : 16 px sous la dernière bulle (m56 corrigé), plus de disque |
| `heros-scene-1024.png`, `heros-scene-1440.png` | Scène ×2 : troisième échange sans promesse (m53 corrigé) |
| `catalogue-390.png`, `catalogue-1024.png` | Catalogue d'exemple |
| `fiche-390.png`, `fiche-1440.png` | Fiche GEM-002 (sur commande), configuration vide |
| `panier-390.png` | Tiroir avec 3 lignes, configuration vide |
| `recherche-vide-390.png` | Recherche sans résultat |
| `test-afficher-plus-bas-390.png`, `test-afficher-plus-bas-1440.png` | Bas du catalogue de 119 articles : « 24 sur 119 articles » et « Afficher 24 articles de plus » |
| `test-afficher-plus-focus-390.png` | Après « Afficher plus » au clavier : focus sur la 25ᵉ carte |
| `test-catalogue-velos-1024.jpg` | Famille Vélos, 28 articles : variantes des rayons ; « Afficher 4 articles de plus » (m61) |
| `test-catalogue-vaisselle-1440.jpg` | Faïence en six variantes (m54) ; paire identique en 2ᵉ rangée (m60) ; carte « Demander le prix » sans numéro (m57) |
| `test-motifs-119.jpg` | Planche des 78 motifs du catalogue de 119 articles, rendus par `<use>` |
| `test-fiche-motif-1440.png`, `test-fiche-motif-390.png` | Motif partagé sur la fiche (rendu correct) ; échelle agrandie (m62) |
| `test-panier-motif-390.png` | Motif partagé dans le tiroir du panier (rendu correct) |
| `wa-demander-prix-360.png` | Carte « Demander le prix » avec numéro, ×2 à 360 px : icône écrasée, texte décentré (m58) |

## Verdict

**Prêt pour validation.** Il n'y a ni bloquant ni majeur, et toutes les notes sont de 8 ou plus. M10
est corrigé avec une marge confortable : 94 à 96 sur un catalogue de 119 articles, et le DOM est
divisé par dix. Les cinq mineurs du tour 5 sont corrigés. Cinq mineurs restent (m58 à m62), dont
deux sont à corriger avant la mise en ligne (m58 et m59). Les trois autres peuvent attendre un
retour de Luciano sur le vrai catalogue.
