# Critique du site vitrine DLEC — tour 5

Relecture du 8 décembre 2026, branche `site-web`, commit `3127376` (« site: corrections du tour 4 »).
Le site a été construit, servi, puis regardé comme le ferait un client exigeant. La référence reste
`inspiration.md` : boutiques primées et sites des grandes marques, variante A « Latérite ».

**Contrainte externe prise en compte.** Il n'y a toujours aucune photo : Unsplash et Pexels sont
inaccessibles depuis cet environnement, et Luciano en a été informé. L'absence de photo n'est donc
pas comptée comme un défaut. Seule la direction illustrée est jugée.

## Méthode

- **Build et contrôles.** `npm ci`, puis `MSYS_NO_PATHCONV=1 VITE_BASE=/AxelorERP/ npm run build`. `npm run lint`, `npx tsc --noEmit` et `npm run test:types` passent **sans avertissement**. `test:types` affiche `[test:types] 79 cas réussis sur 79`. Deux builds successifs donnent le même hachage (`index-C13csMQl.js`) : le build est reproductible.
- **Paquets compressés.** Le site revient à un seul paquet principal :

  | Paquet | Taille compressée | Tour 4 |
  | --- | --- | --- |
  | `index-*.js` (paquet initial) | **142,8 Ko** | 139,3 + 2,9 + 2,1 Ko |
  | `motion-features-*.js` (chargé après le premier affichage) | 27,7 Ko | 27,8 Ko |
  | Total | 170,5 Ko (seuil : 200 Ko) | 172,1 Ko |

- **Serveurs utilisés.**
  - Captures : `VITE_BASE=/AxelorERP/ npm run preview`.
  - Contrôles réseau et Lighthouse : un serveur statique qui imite GitHub Pages. Il sert `dist` sous `/AxelorERP/`, traduit `x` en `x.html`, renvoie `404.html` avec le code 404 et compresse en gzip.
  - Contrôle `VITE_BASE=/` : le même serveur, à la racine.
- **Configuration « WhatsApp renseigné ».** Le temps d'un build, `config/boutique.json` a reçu :
  - un numéro factice `+237 690 00 00 00` ;
  - les liens TikTok et Facebook ;
  - une adresse, des horaires et un texte de livraison.

  Le fichier a été **restauré** : `git diff` est vide.
- **Catalogues piégés**, copiés tour à tour dans `data/catalogue.json`, puis **supprimés**. `site_web/data/` ne contient plus que `catalogue.sample.json`.
  - Le catalogue de 99 articles du tour 4, pour une comparaison à l'identique.
  - Un catalogue de **119 articles**, qui ajoute à celui du tour 4 vingt noms nouveaux. Le but : juger m49 et la variété des motifs sur une famille riche en accessoires (« Sonnette vélo », « Pédales vélo », « Câble de frein », « Draisienne », « Vélo sans pédales », « Congélateur armoire 7 tiroirs », « Congélateur droit 250 L », « TV-Box 4K », « Android TV Box », « Verre mesureur 1 L », « Égouttoir à vaisselle », « Passoire inox », etc.).
- **Outils.**
  - Playwright 1.49 avec Chrome : captures pleine page à 360, 390, 768, 1024 et 1440 px (accueil, catalogue, fiche GEM-003, panier rempli, recherche vide), captures ×2 du héros et des visuels, relevé de la console, des débordements et des cibles tactiles.
  - Mesures sous réseau lent : latence 400 ms, 1,6 Mb/s.
  - axe-core, puis le parcours au clavier.
  - Lighthouse 12 en mode mobile, avec une comparaison A/B sur le catalogue de 99 articles.
- **Expériences de diagnostic**, faites sur une **copie** de l'application dans un dossier temporaire. `site_web/app/` n'a pas été modifié. Ces expériences servent à étayer M10.

## Notes

| Critère | Note | Justification |
| --- | --- | --- |
| Impact visuel | **8/10** | Le téléphone du héros raconte enfin une conversation complète à 1024 et 1440 px. Les motifs sont plus calmes et varient d'un article à l'autre. Mais le disque pâle du héros ne dit toujours rien, et les tuiles « Vaisselle » restent identiques (m54). |
| Cohérence de la charte | **9/10** | Le trait reste unifié et l'accent n'est utilisé que pour commander. Le disque de fond n'est plus coupé net (m48 corrigé). Le motif « faïence » jaune est un peu plus saturé que le sable des dessins. |
| Ergonomie mobile | **8/10** | La navigation interne est de nouveau instantanée sur réseau lent (120 à 290 ms). Les cibles font 44 px ou plus et aucun débordement n'apparaît. Sur un catalogue d'une centaine d'articles, l'ouverture du catalogue bloque le téléphone (M10). |
| Parcours de commande | **9/10** | Filtre, recherche, panier, persistance, barre collante et message WhatsApp sont corrects. Le héros promet une « livraison demain » qui n'est pas confirmée (m53). |
| Performance | **7/10** | Le catalogue d'exemple obtient 97 à 98. Mais avec un catalogue réaliste, le catalogue tombe à **84 à 85 pour 99 articles** et à **73 à 82 pour 119 articles**, sous le seuil de 85. C'est une régression : le build du tour 4 obtenait 96 à 97 sur les mêmes 99 articles (M10). |
| Accessibilité | **9/10** | axe : 0 violation dans les trois configurations. Lighthouse à 100, clavier complet, focus visible, piège de focus du tiroir correct. |
| Finition | **8/10** | Le disque est rogné par le seul cadre arrondi, et la sélection n'affiche plus que des dessins. Restent la bulle collée au bord de la scène à 360 et 390 px (m56) et quelques résidus de reconnaissance (m55). |

## État des points du tour 4

Vérifié sur le site construit.

| Point | État | Constat au tour 5 |
| --- | --- | --- |
| m47 Chargement à la demande coûteux | **Corrigé, mais avec un effet de bord** | Un seul paquet, et plus de `hydrateFallbackElement`. Mesures à 400 ms de latence et 1,6 Mb/s : la fiche ouverte directement s'affiche en **2,12 s** (2,47 s au tour 4, 2,07 s au tour 3), après 0,53 s de page blanche pendant le téléchargement. Le catalogue s'affiche en 2,11 s. Navigation interne : accueil → catalogue en **179 à 289 ms** (605 ms au tour 4), carte → fiche en **113 à 121 ms** (512 ms au tour 4). Rechargement : 0,53 s. Aucun message dans la console. En revanche, le rendu de tout le catalogue se fait désormais dans la même tâche que le démarrage du script : voir **M10**. Je reconnais que ma critique 4 annonçait que cette option avait un effet « négligeable » ; c'est vrai pour 11 articles, mais pas pour 100 |
| m48 Disque coupé net sous l'étiquette | **Corrigé** | Sur la fiche GEM-003 à 1440 px et sur ELE-001 à 390 px, le disque n'est plus coupé que par le cadre arrondi. Même chose sur les cartes « 200 L », « 43 pouces » et « 10 L » à 360 px (`fiche-visuel-1440.png`, `cartes-etiquette-360.png`) |
| m49 Résidus de reconnaissance | **Corrigé** | « TV Box Android 4K », « Congélateur vertical 5 tiroirs », « Verre doseur 500 ml » et « Vélo d'équilibre » reçoivent maintenant le motif. La règle généralise sur les noms inédits : « TV-Box 4K », « Android TV Box », « Draisienne », « Vélo sans pédales » et « Congélateur armoire 7 tiroirs » reçoivent le motif, et « Mini frigo bar », « Clim mobile » et « Assiette creuse » reçoivent le bon dessin. Deux nouveaux résidus, de même nature : m55 |
| m50 Motifs identiques en rangée | **Corrigé en partie** | Variante par article (rotation, échelle, décalage) et voile sable au centre. Sur les rayons (vélos), les ondes, les écailles, les chevrons et la grille, deux tuiles voisines ne se ressemblent plus, et la rangée se lit comme un papier d'emballage, plus comme « image à venir » (`test-catalogue-velos-1440.jpg`, `test-catalogue-bebe-1024.jpg`). Le motif « assiettes » est remplacé par un treillis abstrait. Mais ce treillis de faïence est symétrique : la rotation ne le change pas, et le décalage d'une demi-maille non plus. Seule l'échelle varie, d'où une rangée de 4 tuiles jaunes presque identiques (m54) |
| m51 « Tondeuse à gazon » dans la sélection | **Corrigé** | Sur le catalogue de 119 articles, la sélection montre : Vélo adulte, Réfrigérateur 200 L, Smart TV 55 pouces, Marmite 10 L, Chaise, Poussette, Chaîne de vélo, Grand réfrigérateur américain. Ce sont 8 dessins, aucun motif, et « Autres articles » est exclu (`test-selection-1440.png`) |
| m52 Écran du téléphone à moitié vide | **Corrigé en partie** | À 1024 et 1440 px, un troisième échange remplit l'écran, avec 16 px de marge sous la dernière bulle (`heros-scene-1024.png`, `heros-scene-1440.png`). Le disque pâle en haut à gauche est resté, et le texte ajouté pose un problème de contenu (m53) |

**Bilan : 4 points corrigés et 2 en partie. La correction de m47 provoque une régression de
performance sur les grands catalogues, classée majeure (M10).**

## Problèmes

Les captures sont dans `site_web/docs/captures/tour-5/`. Le préfixe `test-` désigne le catalogue de
119 articles, et `wa-` le build avec le numéro factice.

### Bloquants

Aucun.

### Majeurs

| # | Page · largeur | Capture | Constat | Correction attendue |
| --- | --- | --- | --- | --- |
| M10 | Catalogue (sans filtre) · mobile, catalogue réaliste | — (mesures ci-dessous) | **Le catalogue bloque le téléphone dès qu'il dépasse quelques dizaines d'articles.** Lighthouse mobile, mêmes 99 articles : **84 à 85** avec le build du tour 5 (TBT 500 à 560 ms), contre **96 à 97** avec le build du tour 4 (TBT 100 à 140 ms). Avec 119 articles : **73, 75, 80 et 82** (TBT de 610 à 1 180 ms, 7 466 nœuds). Le seuil des instructions est 85. Le diagnostic, fait sur une copie de l'application, repose sur deux expériences. **A** : le code du tour 5 avec les pages de nouveau chargées à la demande obtient **96 à 97** (TBT 90 à 110 ms), avec le même nombre de nœuds (6 132). La cause est donc que le paquet unique exécute le script et le rendu de 99 cartes dans **une seule longue tâche** (500 ms simulés). **B** : le code du tour 5, paquet unique, ne rendant que les **24 premières cartes**, obtient **96** (TBT 140 ms, 1 291 nœuds). Deux facteurs aggravent le cas. D'abord, les motifs sont devenus plus lourds : 141 nœuds par carte en gros électroménager (89 au tour 4), 148 en bébé (113), 120 en vaisselle, contre 23 à 25 pour une carte dessinée. Ensuite, la navigation interne vers le catalogue crée déjà une tâche de 600 à 650 ms avec le processeur ralenti 4 fois, dans les deux builds. Le catalogue d'exemple (11 articles) n'est pas touché (97). Mais le vrai catalogue d'Axelor en contiendra vraisemblablement des dizaines ou des centaines, et les clients ouvrent le site sur des téléphones d'entrée de gamme | Garder le paquet unique (m47 reste corrigé), mais **n'afficher que les 24 premiers articles**, puis un bouton « Afficher 24 articles de plus » qui indique le reste (« 95 autres articles »). C'est le « Load more » de Muuto (`inspiration.md`, 1.2). Le compteur de résultats, la recherche et les filtres continuent de porter sur tout le catalogue. En complément, alléger les motifs : un seul `<pattern>` ou `<symbol>` par famille, défini une fois dans la page et réutilisé par `<use>` ou `fill="url(#…)"`, pour ramener chaque tuile à une dizaine de nœuds. Objectif : Lighthouse ≥ 90 et TBT ≤ 200 ms sur un catalogue de 119 articles |

### Mineurs

| # | Page · largeur | Capture | Constat | Correction attendue |
| --- | --- | --- | --- | --- |
| m53 | Accueil, héros · 1024, 1440 | `heros-scene-1024.png`, `heros-scene-1440.png` | **Le héros promet une livraison le lendemain.** L'échange ajouté (« Livraison demain ? » / « Oui, avec plaisir ! ») engage la boutique sur un délai que Luciano n'a pas fixé. Or le reste du site dit le contraire : la fiche annonce « frais et délai confirmés sur WhatsApp », et la question sur les délais est masquée tant qu'elle n'est pas renseignée (`inspiration.md`, 3.1, point 7). C'est moi qui avais suggéré ce texte au tour 4 : l'erreur vient de la critique. Par ailleurs, le disque pâle en haut à gauche, signalé en m52, est toujours là | Un échange qui ne promet rien : « Vous livrez à Bastos ? » / « Oui, partout à Yaoundé. On vous propose un créneau. ». Ou reprendre le champ `livraison` de `boutique.json` quand il est rempli. Retirer le disque, ou en faire un élément du récit |
| m54 | Catalogue, famille Vaisselle · toutes (vrai catalogue) | `test-catalogue-vaisselle-1440.jpg` (dernière rangée) | Le treillis de faïence est symétrique par quart de tour et périodique sur une demi-maille. Sur ses 8 variantes, seules les 2 échelles se distinguent. Résultat : « Plateau de service », « Set de couverts », « Passoire » et « Planche à découper » forment une rangée de 4 tuiles jaunes quasi identiques. Leur jaune est aussi plus soutenu que le sable des dessins voisins | Pour ce motif, faire varier ce qui se voit : la position du voile (centre du dégradé tiré du code), un pétale plein sur N, ou trois échelles. Rapprocher son fond du sable, comme les autres motifs |
| m55 | Catalogue, fiche · toutes (vrai catalogue) | — (journal du build) | Deux résidus de même nature que m49 : **« Congélateur droit 250 L » → congélateur coffre** (forme fausse : « droit » est un synonyme courant de « vertical »), et « Verre mesureur 1 L » → verres à boire (approximation) | Ajouter `congélateur droit` et `verre mesureur` (voire `verre gradué`) à `OTHER_OBJECT_PHRASES`, avec un cas de test chacun. Ou dessiner un congélateur armoire, puisque « congélateur » seul est ambigu |
| m56 | Accueil, héros · 360, 390 | `heros-scene-360.png` | La deuxième bulle (« Bien reçu, merci !… ») s'arrête **exactement** sur le bord bas de la scène (0 px de marge mesuré), si bien que son coin inférieur gauche arrondi est rogné. À 768, 1024 et 1440 px, la dernière bulle garde 16 px de marge. Le défaut existait au tour 4 | Garder 12 à 16 px de marge comme aux autres largeurs (bulle plus courte : « Bien reçu ! Nous confirmons la livraison. »), ou faire franchement passer la bulle sous le bord |
| m57 | Catalogue, carte d'un article « Prix sur demande » · toutes (vrai catalogue) | `test-catalogue-vaisselle-1440.jpg` (« Bouilloire électrique ») | La carte n'a aucune action : pas de bouton, et la puce « En stock » descend à la hauteur des boutons voisins. La fiche, elle, propose bien « Demander le prix sur WhatsApp » | Remplacer le bouton par un lien contour « Demander le prix », qui mène à la fiche ou ouvre WhatsApp, pour garder la même structure que les autres cartes |

## Parcours fonctionnel (build `/AxelorERP/` avec numéro factice, 390 px)

| Étape | Résultat |
| --- | --- |
| Filtre « Vélos et pièces » | 2 articles, URL `?famille=VEL`, `aria-pressed="true"`. Correct |
| Recherche | « velo » 2, « REFRIGERATEUR » 2, « frigo » 2, « refrigirateur » 2, « tele » 1, « tv » 1, « gaziniere » 1, « assiette » 1, « bebe » 1, « 200 l » 1, « chaine » 1, « pousette » 1, « enceinte bluetooth » 1. « vel-001 », « VEL-001 », « vel 001 » et « gem-002 » donnent 1 article. « refregirateur » et « velo enfant » donnent 0. L'URL suit la frappe. Correct |
| Tri | Prix croissant : Chaîne de vélo, Lot de 6 assiettes, Marmite 10 L, Chaise. Correct |
| Ajout depuis une carte | Le tiroir s'ouvre avec une confirmation persistante : « « Vélo adulte » a été ajouté à votre panier. ». Correct |
| Fiche GEM-002, quantité 3 | « Total : 720 000 FCFA ». Le bloc d'achat et la barre collante (« 3 × Réfrigérateur 300 L, 720 000 FCFA ») envoient le même message. Après l'ajout : « Déjà 3 dans votre panier », puis « Ajouter encore ». Correct |
| Panier : +, −, saisie 5, 0, 150 | La saisie 0 revient à 1, et 150 est limitée à 99. Correct |
| Rechargement | Les lignes, le nom « Awa Test & Fils » et le quartier « Bastos #3 » sont conservés (`dlec-panier-v1`). Le bouton du panier s'annonce « Ouvrir le panier, 103 articles, 1 597 000 FCFA ». Correct |
| Retirer | Le focus passe au « Retirer » suivant, puis au titre « Votre panier » quand le panier est vide. Correct |
| Recherche vide | Actions « Effacer la recherche » et « Demander sur WhatsApp », de 48 px. Correct |
| Héros avec WhatsApp, 360 × 740 | « Voir le catalogue » (bas à 471 px) et « Commander sur WhatsApp » (bas à 531 px) sont visibles sans défilement (`wa-premier-ecran-360.png`) |
| Configuration vide | Aucun lien `wa.me`. Fiche et panier en `aria-disabled`, avec « Numéro WhatsApp bientôt disponible ». Aucun « undefined », « null » ni « NaN » |
| `VITE_BASE=/` | Accueil, catalogue, `?famille=GEM`, fiche ELE-001, CTA et cartes fonctionnent. Police chargée, liens en `/…`, aucune erreur, aucune réponse 4xx |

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

## Console

**Aucun message** de type `error` ou `warning`, ni aucune `pageerror`, dans les quatre configurations
(vide, numéro factice, catalogues piégés, `VITE_BASE=/`). Cela couvre :

- les 25 captures de `npm run preview` aux 5 largeurs ;
- le parcours fonctionnel ;
- les ouvertures directes et les rechargements sous réseau lent ;
- les captures du catalogue piégé ;
- le contrôle `VITE_BASE=/`.

Le build, `npm run lint`, `tsc --noEmit` et `npm run test:types` ne produisent aucun avertissement.
Aucun débordement horizontal, à aucune largeur.

## Accessibilité

- **axe-core** (tags `wcag2a`, `wcag2aa`, `wcag21a`, `wcag21aa`, `wcag22aa`, `best-practice`) : **0 violation**.
  - Pages contrôlées : accueil, catalogue, fiche GEM-003, recherche vide, 404, panier rempli et panier vide.
  - Largeurs : 390 et 1440 px.
  - Configurations : preview vide, numéro factice et catalogue de 119 articles.
  - Résultats « incomplets » : uniquement `color-contrast`, de 2 à 8 nœuds par page, et jusqu'à 209 nœuds sur le catalogue piégé. La raison donnée par axe est toujours la même : « Element's background color could not be determined because it is overlapped by another element ». Ces textes sont recouverts par le lien étiré de la carte (`after:absolute after:inset-0`), qui est transparent. Ils sont en `--ink` ou `--ink-muted` sur blanc.
- **Clavier** :
  - le lien d'évitement mène au contenu (premier arrêt : « Voir le catalogue ») ;
  - l'ordre de tabulation est logique : logo, 7 liens de navigation, recherche, panier, 2 CTA, 6 tuiles, « Voir tout le catalogue », cartes puis « Ajouter », 5 questions (la question sur la livraison apparaît quand le champ est rempli), bloc WhatsApp, TikTok, Facebook, pied de page ;
  - le focus est visible partout (2 px, en accent, en encre ou en `--accent-on-dark` selon le fond) ;
  - le tiroir garde le focus pendant 12 tabulations, Échap le ferme et le focus revient sur « Ajouter Marmite 10 L au panier » ;
  - Entrée dans la recherche garde le focus, et Entrée ouvre les questions fréquentes.
- **Cibles tactiles** :
  - boutons de 44 à 48 px ;
  - les noms de cartes (21 à 43 px de haut) sont des liens étirés sur toute la carte ;
  - le champ de quantité (40 × 24 px) est placé dans un sélecteur de 44 px.

## Lighthouse mobile

Indice de performance de la machine : 1 144 à 1 716 pendant les passages, une charge normale.

**Catalogue d'exemple (11 articles), le site tel qu'il sera publié aujourd'hui :**

| Page | Serveur | Performance | Accessibilité | Bonnes pratiques | SEO | FCP | LCP | TBT | CLS |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Accueil | `npm run preview` | **97** | **100** | **100** | **100** | 1,8 s | 2,2 s | 90 ms | 0 |
| Catalogue | `npm run preview` | **97** | **100** | **100** | **100** | 1,8 s | 2,2 s | 110 ms | 0 |
| Fiche GEM-003 | `npm run preview` | **98** | **100** | **100** | **100** | 1,8 s | 2,2 s | 60 ms | 0 |
| Accueil | type Pages, gzip | **97** | **100** | **100** | **100** | 1,8 s | 2,2 s | 110 ms | 0 |
| Catalogue | type Pages, gzip | **97** | **100** | **100** | **100** | 1,8 s | 2,2 s | 80 ms | 0 |
| Fiche GEM-003 | type Pages, gzip | **98** | **100** | **100** | **100** | 1,8 s | 2,2 s | 60 ms | 0 |

**Catalogue de 119 articles (serveur type Pages, gzip) :**

| Page | Performance | A11y / BP / SEO | TBT | Nœuds |
| --- | --- | --- | --- | --- |
| Accueil | 96 | 100 / 100 / 100 | 160 ms | 639 |
| Fiche VEL-201 | 97 | 100 / 100 / 100 | 70 ms | 280 |
| Catalogue `?famille=VEL` (28 articles) | 91 | 100 / 100 / 100 | 300 ms | 1 003 |
| **Catalogue complet** (4 passages) | **73 / 75 / 80 / 82** | 100 / 100 / 100 | 1 180 / 1 070 / 680 / 610 ms | 7 466 |

**Comparaison sur le même catalogue de 99 articles (page catalogue) :**

| Build | Passages | TBT | Nœuds |
| --- | --- | --- | --- |
| Tour 4 (pages à la demande) | 96, 97, 97, 96 | 100 à 140 ms | 4 554 |
| **Tour 5** (paquet unique) | **85, 84, 84, 85, 85** | 500 à 560 ms | 6 132 |
| Expérience A : tour 5 avec les pages à la demande | 97, 96 | 90 à 110 ms | 6 132 |
| Expérience B : tour 5, paquet unique, 24 premières cartes | 96, 96 | 140 ms | 1 291 |

Avec le catalogue d'exemple, tous les seuils sont atteints (85 / 95 / 95 / 90). Avec un catalogue
réaliste, la page catalogue passe sous le seuil de performance (M10). Le JavaScript initial pèse
142,8 Ko compressés, sous le seuil de 200 Ko. Lighthouse signale toujours `unused-javascript` :
97 Kio sur l'accueil, 75 Kio sur le catalogue et 99 Kio sur la fiche, surtout `react-dom`.

## Regard de directeur de création sur les nouveautés

- **Troisième échange du téléphone.** En grand format, la scène est enfin aboutie : une vraie conversation de commande, bien rythmée, avec l'écran rempli sans être chargé. C'est la meilleure version du héros. Mais une vitrine ne doit pas promettre ce que la boutique n'a pas décidé (m53). Le disque pâle reste un élément sans rôle.
- **Variantes de motifs.** Le principe est bon et l'exécution soignée. Le voile sable au centre rapproche les motifs des tuiles dessinées. La rotation et l'échelle suffisent à casser l'effet papier peint sur les rayons, les écailles et les chevrons : une rangée de huit accessoires de vélo se lit maintenant comme une famille cohérente, plus comme une erreur. Le motif est parfois si pâle qu'il frôle la tuile vide, mais c'est le bon côté de l'erreur. Seule la faïence n'en profite pas (m54). Le prix caché de ces motifs, c'est leur poids dans la page (M10).
- **Nouvelle sélection de l'accueil.** Elle est irréprochable : huit objets dessinés, une famille par carte au premier tour, aucune tuile abstraite dans la vitrine.
- **Disque de fond.** Corrigé proprement : sur la grande image de la fiche, il passe sous le cadre arrondi comme sur un visuel de marque.
- **Retour au paquet unique.** Bonne décision pour la navigation : elle redevient instantanée, et la fiche ouverte depuis un lien WhatsApp gagne 0,35 s. Mais avec le vrai catalogue, tout le rendu du catalogue arrive d'un bloc dans la même tâche. La correction est simple et cohérente avec les boutiques de référence : afficher par tranches de 24.
- **Impression générale.** Boutique sobre, chaleureuse et crédible, avec un parcours de commande sans faute. Le site d'exemple est prêt. Ce qui reste concerne le passage au vrai catalogue, qui est précisément le moment de la mise en ligne.

## Captures

| Capture | Contenu |
| --- | --- |
| `accueil-360.png`, `accueil-768.png`, `accueil-1440.png` | Accueil complet, configuration vide, `npm run preview` |
| `heros-scene-360.png` | Scène ×2 à 360 px : bulle collée au bord bas (m56), disque pâle (m53) |
| `heros-scene-1024.png`, `heros-scene-1440.png` | Scène ×2 : troisième échange (m52), « Livraison demain ? / Oui, avec plaisir ! » (m53) |
| `wa-premier-ecran-360.png` | Premier écran à 360 × 740 avec les deux CTA (numéro factice) |
| `catalogue-390.png`, `catalogue-1024.png` | Catalogue d'exemple |
| `fiche-390.png`, `fiche-1440.png`, `fiche-visuel-1440.png` | Fiche GEM-003 ; disque rogné par le seul cadre arrondi (m48 corrigé) |
| `cartes-etiquette-360.png` | Cartes « 200 L », « 43 pouces », « 10 L » ×2 (m48 corrigé) |
| `panier-390.png` | Tiroir avec 3 lignes, configuration vide |
| `recherche-vide-390.png` | Recherche sans résultat |
| `test-catalogue-velos-1440.jpg` | 28 articles de la famille Vélos, dont 21 avec le motif : variantes visibles (m50) |
| `test-catalogue-bebe-1024.jpg` | Écailles en variantes (m50) |
| `test-catalogue-vaisselle-1440.jpg` | Faïence presque identique sur 4 tuiles (m54) ; carte « Prix sur demande » sans action (m57) |
| `test-selection-1440.png` | « Notre sélection » du catalogue de 119 articles : 8 dessins, aucun motif (m51 corrigé) |

## Verdict

**À corriger.** Il n'y a aucun bloquant, mais il reste **un majeur, M10** : sur un catalogue
réaliste, la page catalogue passe sous le seuil Lighthouse de 85 et bloque les téléphones modestes.
La note de performance est de 7/10. C'est une régression introduite par la correction de m47, et
le site d'exemple n'est pas concerné. La correction est connue et a été validée sur une copie :
afficher les 24 premiers articles, puis un bouton « Afficher plus ». Avec cette correction, le
catalogue obtient 96, sans revenir au chargement à la demande.

Ordre recommandé :

1. M10 : pagination du catalogue par 24, puis allègement des motifs (un `<pattern>` ou un `<symbol>` partagé par famille) ;
2. m53 : texte du troisième échange, et retrait du disque pâle ;
3. m54 et m55 : variété de la faïence, et deux expressions à ajouter avec leurs tests ;
4. m56 et m57 : finitions.
