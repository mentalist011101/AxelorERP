# Critique du site vitrine DLEC — tour 4

Relecture du 8 décembre 2026, branche `site-web`, commit `b4f59a5` (« site: corrections du tour 3 »).
Le site a été construit, servi puis regardé avec les yeux d'un client exigeant. La référence reste
`inspiration.md` : boutiques primées et sites des grandes marques, variante A « Latérite ».

**Contrainte externe prise en compte.** Aucune photo n'a pu être ajoutée : Unsplash et Pexels sont
inaccessibles depuis cet environnement, ce qui sera signalé à Luciano dans la PR. L'absence de photo
n'est donc pas comptée comme un défaut. La direction illustrée est jugée sur sa qualité, sa variété
et son impact.

## Méthode

- `npm ci`, puis `MSYS_NO_PATHCONV=1 VITE_BASE=/AxelorERP/ npm run build`. `npm run lint`, `npx tsc --noEmit` et `npm run test:types` ont réussi **sans aucun avertissement**. `test:types` affiche `[test:types] 72 cas réussis sur 72`. Le build annonce `[dlec] Visuels : 11 articles sur 11 avec photo ou dessin précis, 0 avec le motif de leur famille`.
- Paquets compressés :

  | Paquet | Taille compressée | Évolution depuis le tour 3 |
  | --- | --- | --- |
  | `index-*.js` | 139,3 Ko | 140,5 Ko au tour 3 |
  | `motion-features-*.js` | 27,8 Ko | — |
  | `CataloguePage-*.js` | 2,9 Ko | nouveau |
  | `ProductPage-*.js` | 2,1 Ko | nouveau |

- Captures du parcours standard : `VITE_BASE=/AxelorERP/ npm run preview` (le piège du `README` est désormais documenté).
- Les autres contrôles ont tourné sur un serveur statique qui imite GitHub Pages :
  - `dist` servi sous `/AxelorERP/` ;
  - `x` → `x.html` ;
  - `404.html` renvoyé avec le code 404 ;
  - réponses compressées en gzip.

  Le contrôle `VITE_BASE=/` a été fait sur le même serveur, servi à la racine.
- **Configuration « WhatsApp renseigné ».** Le temps de deux builds, `config/boutique.json` a reçu :
  - un numéro factice `+237 690 00 00 00` ;
  - les liens TikTok et Facebook ;
  - une adresse qui contient déjà la ville (`Carrefour Bastos, Yaoundé`), pour tester m44 ;
  - des horaires et un texte de livraison.

  Le fichier a été **restauré** : `git diff` est vide.
- **Catalogue piégé (M9).** Un `data/catalogue.json` temporaire de **99 articles** a servi à juger M9. Il contenait :
  - les 52 articles du tour 3 ;
  - les 25 noms de M9 qui n'y figuraient pas encore ;
  - **47 noms nouveaux**, absents de `tests/object-types.cases.json`, pour juger si la règle généralise : « TV Box Android 4K », « VTT 26 pouces », « Congélateur vertical 5 tiroirs », « Verre doseur 500 ml », « Lit pour bébé », « Table de cuisson 4 feux », « Vélo d'équilibre », etc.

  Le fichier a été **supprimé** après le build. `git status` est propre, hors de ce rapport et de ses captures.
- Playwright 1.49 avec Chrome :
  - captures pleine page à 360, 390, 768, 1024 et 1440 px : accueil, catalogue, fiche GEM-003, panier rempli, recherche vide ;
  - captures zoomées du héros, des tuiles et des visuels ;
  - relevé de la console, des débordements horizontaux et des cibles tactiles ;
  - mesure de l'épaisseur affichée du trait des dessins ;
  - scripts `scene.mjs` et `tiles.mjs` ;
  - mesure du chargement à la demande sous réseau lent : latence 400 ms, 1,6 Mb/s, comparée au build du tour 3.
- axe-core (WCAG 2.0, 2.1 et 2.2 A et AA, plus les bonnes pratiques), parcours au clavier, puis Lighthouse 12 en mode mobile.

## Notes

| Critère | Note | Justification |
| --- | --- | --- |
| Impact visuel | **8/10** | Le héros est enfin composé proprement aux 5 largeurs et le trait est le même partout. La scène reste un peu générique : l'écran du téléphone est à moitié vide à 1024 et 1440 px. Sur un vrai catalogue, les motifs de famille identiques forment des rangées monotones (m50). |
| Cohérence de la charte | **9/10** | Trait unifié à 2,5 px d'écran (1,75 px dans les vignettes du panier), mesuré à toutes les largeurs. Palette et accent tenus. Les motifs de famille restent ton sur ton. |
| Ergonomie mobile | **8/10** | Tuiles, cartes, CTA et panier sont conformes, et les cibles font 44 px ou plus. Sur réseau lent, la première navigation vers le catalogue ou une fiche ne donne plus de retour pendant environ 0,5 s (m47). |
| Parcours de commande | **9/10** | Filtre, recherche, panier, persistance, barre collante et message WhatsApp sont tous corrects. La mention « À régler à la livraison » est corrigée. |
| Performance | **8/10** | Lighthouse de 92 à 98 quand la machine est à sa charge normale. Mais le découpage en pages à la demande ne gagne que 1,2 Ko sur l'accueil, et il coûte un aller-retour réseau sur une fiche ouverte depuis un lien partagé (m47). |
| Accessibilité | **9/10** | axe : 0 violation dans les trois configurations. Lighthouse à 100, clavier complet, focus visible, piège de focus du tiroir correct. |
| Finition | **8/10** | Les chevauchements du héros ont disparu, les flèches des tuiles sont alignées, le matelas et les verres sont lisibles. Le disque de fond reste coupé net sous l'étiquette de taille, sur la fiche et sur les cartes (m48). |

## État des points du tour 3

Vérifié sur le site construit.

| Point | État | Constat au tour 4 |
| --- | --- | --- |
| **M9** Pièces et dérivés illustrés par l'appareil complet | **Corrigé** | Les 25 noms de la critique 3 reçoivent tous le motif de la famille, et plus aucun appareil complet. Par exemple : Siège vélo enfant, Béquille, Dérailleur, Rayon, Porte-bagages, Gourde, Cadre, Vélo d'appartement, Chaîne hi-fi, Décodeur TV, Box TV Android, Barre de son, Joint et Bac à glaçons de réfrigérateur, Hotte de cuisinière, Tuyau de machine à laver, Verre trempé, Table à langer, Plateau et Pied de table, Table de nuit, Chaise haute, Tapis de chaise, Lit bébé, Ventilateur de plafond. Sur les **47 noms nouveaux**, la règle généralise bien : « VTT 26 pouces », « Mini frigo bar », « Cocotte-minute », « Réfrigérateur-congélateur », « Clim mobile » et « TV LED 32 pouces » sont reconnus, et « Lit pour bébé », « Table de cuisson », « Roue de poussette », « Matelas à langer », « Fer à lisser » et « Samsung Smart TV » reçoivent le motif. Deux résidus faux et trois approximations : voir m49. Le build journalise le visuel de **chaque** article (`[dlec]   ELE-210 « TV Box Android 4K » → dessin « televiseur »`), et `npm run test:types` passe ses 72 cas |
| m27 JavaScript inutilisé | **Corrigé en partie, à clore** | Catalogue et fiche sont chargés à la demande, mais l'accueil ne gagne que 1,2 Ko (140,5 → 139,3 Ko) et Lighthouse signale toujours 93 Kio inutilisés : c'est essentiellement `react-dom`, incompressible. Le découpage a en revanche un coût, décrit en m47. Je propose de clore m27 et de traiter m47 |
| m39 Composition de la scène du héros | **Corrigé** | `scene.mjs` : aucun carton sous le téléphone et aucun carton collé au bord, aux 5 largeurs. Écart carton–téléphone de 21 px à 360 px, 23 px à 390 px, 107 px à 768 px, 23 px à 1024 px et 24 px à 1440 px. Le petit carton est masqué à 360, 390 et 1024 px, et entier à 768 et 1440 px. Voir `heros-*-zoom.png` |
| m40 Repères désalignés, « Paiement » en chiffre | **Corrigé** | « 6 / 100 % / 3 500 FCFA » sont alignés en haut à 360 px. « Premier prix » est calculé sur le catalogue et ignore les prix à 0 (2 500 FCFA sur le catalogue piégé, qui contient un article à 0). La pastille de la scène a été retirée. Le paiement à la livraison n'est plus dit qu'une fois dans le premier écran |
| m41 Visuel neutre qui répète la famille | **Corrigé** | Plus aucun texte dans le visuel : un motif ton sur ton propre à chaque famille (rayons, façades, ondes, assiettes, parquet, écailles, adhésif). La carte ne dit donc plus la famille qu'une fois. Reste un défaut de rythme sur un vrai catalogue : m50 |
| m42 Trois épaisseurs de trait | **Corrigé** | Trait mesuré de 2,5 px d'écran dans le héros, les tuiles, les cartes et la fiche, aux 5 largeurs (à part deux détails volontaires de 1,5 et 3,5 px). 1,75 px dans les vignettes du panier |
| m43 Matelas illisible, verres à paille | **Corrigé** | Matelas de profil avec son plateau ; verre à pied et gobelet, sans paille. Lisibles à 390 px (`test-dessins-matelas-verres.png`) |
| m44 « Yaoundé, Yaoundé » | **Corrigé** | Avec l'adresse « Carrefour Bastos, Yaoundé », le pied de page n'affiche la ville qu'une fois |
| m45 « Payé à la livraison » | **Corrigé** | « À régler à la livraison ou par Mobile Money. » |
| m46 Flèches des tuiles désalignées | **Corrigé** | Dans chaque rangée, les flèches sont à la même hauteur à 640, 768, 1024, 1280 et 1440 px (par exemple +216 px dans les trois tuiles à 768 px, alors que le titre fait 25 ou 50 px). `tiles.mjs` : 30 tuiles, aucun chevauchement. Seul reste un léger écart de hauteur entre les deux rangées à 1024 px (301 et 332 px), qui passe inaperçu |

**Bilan : 9 points corrigés sur 10, dont le majeur M9. m27 est à clore et remplacé par m47.**

## Problèmes

Les captures sont dans `site_web/docs/captures/tour-4/`. Le préfixe `wa-` désigne le build avec le
numéro factice, et `test-` le catalogue piégé. Dans les captures `*-zoom.png`, l'en-tête collant qui
recouvre le haut du héros est un effet de la capture par élément, pas un défaut du site.

### Bloquants

Aucun.

### Majeurs

Aucun.

### Mineurs

| # | Page · largeur | Capture | Constat | Correction attendue |
| --- | --- | --- | --- | --- |
| m47 | Catalogue et fiche · toutes, réseau lent | — (mesures ci-dessous) | **Le chargement à la demande coûte plus qu'il ne rapporte.** Les pages `catalogue.html` et `article/<code>.html` ne préchargent pas leur fichier : le navigateur ne le découvre qu'après avoir exécuté `index-*.js`, ce qui ajoute un aller-retour réseau. Mesures à 400 ms de latence et 1,6 Mb/s, comparées au build du tour 3 : la fiche ouverte directement (le cas d'un lien partagé sur WhatsApp ou TikTok) s'affiche en **2,47 s au lieu de 2,07 s**, après 0,45 s de page vide (`hydrateFallbackElement`). La première navigation interne prend **605 ms au lieu de 145 ms** (accueil → catalogue) et **512 ms au lieu de 107 ms** (carte → fiche). Pendant ce temps, rien ne se passe à l'écran et l'URL ne change pas, alors le client risque de toucher le lien une seconde fois. Le gain est de 1,2 Ko sur l'accueil. Aucun avertissement dans la console, aucun écran vide visible au rechargement (60 ms, depuis le cache) | Au choix : (a) dans `plugins/dlec-site.ts`, injecter `<link rel="modulepreload" href="…/CataloguePage-*.js">` dans `catalogue.html`, et le fichier de la fiche dans chaque `article/*.html` (les noms sont dans le manifeste de Vite) ; et, depuis l'accueil, précharger les deux pages pendant un temps mort (`requestIdleCallback(() => import('./pages/CataloguePage'))`) ou au survol et au toucher des liens. (b) Ou revenir à un seul paquet : la différence est négligeable |
| m48 | Fiche (visuel principal) et cartes avec étiquette de taille · toutes | `fiche-1440.png`, `fiche-visuel-1440.png`, `test-selection-1440.png`, `test-dessins-matelas-verres.png` | Sur les visuels qui portent une étiquette (« 4 feux », « 200 L », « 43 pouces », « 10 L », « 2 places », « 250 ml »), le disque beige du fond est **coupé net** : un bord horizontal sous la bande réservée à l'étiquette, et souvent un bord vertical à droite ou à gauche. Le dessin intérieur est décalé de 28 px (correction de m31), et le disque est rogné par ce cadre invisible au lieu du cadre arrondi. Le défaut existait déjà au tour 3 et m'avait échappé. On le voit surtout sur la grande image de la fiche, à 1440 px | Dessiner le disque dans le calque extérieur, rogné par le cadre arrondi, et ne décaler que l'objet. Ou laisser déborder le SVG intérieur (`overflow: visible`) |
| m49 | Catalogue, fiche, accueil · toutes (vrai catalogue) | `test-motifs-et-residus.png` | Résidus de reconnaissance sur des noms absents des tests : **« TV Box Android 4K » → téléviseur** (alors que « Box TV Android » donne bien le motif ; or « TV Box » est l'ordre courant dans le commerce), et **« Congélateur vertical 5 tiroirs » → congélateur coffre**, une forme fausse. Approximations acceptables mais à surveiller : « Verre doseur » → verres à boire, « Vélo d'équilibre » → vélo à pédales, « Table TV » → table, « Chaise de bureau » → chaise de salle à manger | Ajouter `tv box`, `congélateur vertical`, `verre doseur` et `vélo d'équilibre` à `OTHER_OBJECT_PHRASES` (ou dessiner un congélateur armoire), avec un cas de test chacun. Ces cas montrent l'intérêt du journal du build : rappeler à Luciano, dans la PR, de le relire après le premier export réel |
| m50 | Catalogue · toutes (vrai catalogue) | `test-catalogue-velos-1440.png`, `test-catalogue-electronique-1440.png` | Les motifs sont soignés, mais **identiques pour tous les articles d'une famille**. Sur le catalogue piégé, où 54 articles sur 99 reçoivent le motif, cela donne des rangées de 3 ou 4 papiers peints identiques qui se lisent comme « image à venir ». Leur fond de couleur (rose, gris) et leur texture couvrante pèsent plus lourd que les dessins posés sur le sable. Le motif « Vaisselle » montre des assiettes, donc un objet : un égouttoir y semble vendu avec des assiettes | Varier le motif par article (décalage, échelle ou rotation tirés du code de l'article). L'estomper vers le centre, ou le limiter à une bande, pour retrouver le calme des dessins. Rapprocher son fond du sable des dessins (teinte de famille à 40–50 %). Pour la vaisselle, préférer un motif abstrait (cercles concentriques décalés) à des assiettes entières |
| m51 | Accueil, « Notre sélection » · toutes (vrai catalogue) | `test-selection-1440.png` | La sélection prend un article par famille, « Autres articles » compris. Sur le catalogue piégé, elle montre « Tondeuse à gazon » avec un motif à rayures, alors que 45 articles dessinés étaient disponibles. C'est le seul visuel sans objet de la vitrine | N'y retenir que des articles dessinés (ou photographiés) quand il y en a assez, et exclure la famille inconnue |
| m52 | Accueil, héros · 1024, 1440 | `heros-1024-zoom.png`, `heros-1440-zoom.png` | Entre l'en-tête de discussion et la première bulle, le téléphone montre une zone vide d'environ 35 % de sa hauteur visible. La scène paraît inachevée. Le disque pâle en haut à gauche ne raconte rien | Remonter la conversation ou y ajouter un troisième échange court (« Livraison demain à Bastos ? » / « Oui, entre 10 h et 12 h »), ou réduire la hauteur du téléphone à ces largeurs. Retirer le disque, ou en faire un élément du récit |

## Parcours fonctionnel (build `/AxelorERP/` avec numéro factice, 390 px)

| Étape | Résultat |
| --- | --- |
| Filtre « Vélos et pièces » | 2 articles, URL `?famille=VEL`, `aria-pressed="true"`. Correct |
| Recherche | « velo » 2, « REFRIGERATEUR » 2, « frigo » 2, « refrigirateur » 2, « tele » 1, « tv » 1, « gaziniere » 1, « assiette » 1, « bebe » 1, « 200 l » 1, « chaine » 1, « pousette » 1, « enceinte bluetooth » 1. « vel-001 », « VEL-001 », « vel 001 » et « gem-002 » donnent 1 article. « refregirateur » (deux fautes) et « velo enfant » donnent 0. L'URL suit la frappe. Correct |
| Tri | Prix croissant : Chaîne de vélo, Lot de 6 assiettes, Marmite 10 L, Chaise. Correct |
| Ajout depuis une carte | Tiroir ouvert, confirmation persistante « « Vélo adulte » a été ajouté à votre panier. ». Correct |
| Fiche GEM-002 (ouverte directement), quantité 3 | « Total : 720 000 FCFA ». Le bloc d'achat et la barre collante (« 3 × Réfrigérateur 300 L, 720 000 FCFA ») envoient le même message. Après ajout : « Déjà 3 dans votre panier », puis « Ajouter encore ». Correct |
| Panier : +, −, saisie 5, 0, 150 | La saisie 0 revient à 1 et 150 est limitée à 99. Correct |
| Rechargement | Lignes, nom « Awa Test & Fils » et quartier « Bastos #3 » conservés (`dlec-panier-v1`). Libellé du bouton : « Ouvrir le panier, 103 articles, 1 597 000 FCFA ». Correct |
| Retirer | Le focus passe au « Retirer » suivant, puis au titre « Votre panier » quand le panier est vide. Correct |
| Ouverture directe et rechargement d'une fiche et du catalogue | Page complète, aucun avertissement. En cache : 60 ms de page vide, imperceptibles. Réseau lent : voir m47 |
| Configuration vide | Aucun lien `wa.me`. Le CTA WhatsApp du héros est masqué. Fiche et panier sont en `aria-disabled` avec « Numéro WhatsApp bientôt disponible ». Aucun « undefined », « null » ni « NaN » |
| `VITE_BASE=/` | Accueil, catalogue, `?famille=GEM`, fiche ELE-001, CTA et cartes fonctionnent. Police chargée, liens en `/…`, aucune erreur |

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

**Aucun message** de type `error` ou `warning`, ni aucune `pageerror`, sur les pages existantes, dans
les quatre configurations (vide, numéro factice, catalogue piégé, `VITE_BASE=/`) et aux cinq largeurs.
Cela couvre :

- les 25 captures de `npm run preview` ;
- le parcours fonctionnel ;
- les ouvertures directes et les rechargements sous réseau lent ;
- le contrôle `VITE_BASE=/`.

Le build, `npm run lint`, `tsc --noEmit` et `npm run test:types` ne produisent aucun avertissement.
Aucun débordement horizontal, à aucune largeur.

## Accessibilité

- **axe-core** (tags `wcag2a`, `wcag2aa`, `wcag21a`, `wcag21aa`, `wcag22aa`, `best-practice`) : **0 violation**. Pages contrôlées : accueil, catalogue, fiche GEM-003, recherche vide, 404, panier rempli et panier vide. Passages à 390 et 1440 px, dans les trois configurations (preview vide, numéro factice, catalogue piégé).
  - Résultats « incomplets » : uniquement `color-contrast`, de 2 à 9 nœuds par page, et jusqu'à 83 nœuds sur le catalogue piégé (texte posé sur les fonds de visuels).
  - Les textes concernés sont en `--ink` sur des teintes claires : contraste supérieur à 12:1.
- **Clavier** :
  - le lien d'évitement mène au contenu (premier arrêt : « Voir le catalogue ») ;
  - l'ordre de tabulation est logique : logo, 7 liens de navigation, recherche, panier, 2 CTA, 6 tuiles, « Voir tout le catalogue », cartes puis « Ajouter », 5 questions, bloc WhatsApp, réseaux, pied de page ;
  - le focus est visible partout (2 px, en accent, en encre ou en `--accent-on-dark` selon le fond) ;
  - le tiroir garde le focus pendant 12 tabulations, Échap le ferme et le focus revient sur « Ajouter Marmite 10 L au panier » ;
  - Entrée dans la recherche garde le focus, et Entrée ouvre les questions fréquentes.
- **Cibles tactiles** :
  - boutons de 44 à 48 px ;
  - les noms de cartes (24 à 43 px de haut) sont des liens étirés sur toute la carte ;
  - le champ de quantité (40 × 24 px) est placé dans un sélecteur de 44 px.

## Lighthouse mobile

Pendant la relecture, la machine était fortement chargée par d'autres applications : l'indice de
performance de Lighthouse est tombé à environ 600, contre environ 1 700 au tour 3. Les premiers
passages ont donc donné 67 à 72 sur l'accueil. Ces premiers passages ne mesurent pas le site.

Le même jour, un passage A/B sur le même serveur a comparé les deux builds :

| Passage | Build du tour 3 | Build du tour 4 |
| --- | --- | --- |
| 1 | 86 | 90 |
| 2 | 94 | 97 |

Il n'y a donc pas de régression. Les scores ci-dessous sont ceux des passages faits avec un indice
de 1 100 ou plus.

| Page | Serveur | Performance | Accessibilité | Bonnes pratiques | SEO | FCP | LCP | TBT | CLS |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Accueil | `npm run preview` | **95** | **100** | **100** | **100** | 1,8 s | 2,0 s | 210 ms | 0 |
| Catalogue | `npm run preview` | **98** | **100** | **100** | **100** | 1,8 s | 2,1 s | 60 ms | 0 |
| Fiche GEM-003 | `npm run preview` | **98** | **100** | **100** | **100** | 1,8 s | 2,1 s | 40 ms | 0 |
| Accueil | type Pages, gzip | **92** | **100** | **100** | **100** | 1,8 s | 2,1 s | 270 ms | 0 |
| Catalogue | type Pages, gzip | **97** | **100** | **100** | **100** | 1,9 s | 2,2 s | 110 ms | 0 |
| Fiche GEM-003 | type Pages, gzip | **96** | **100** | **100** | **100** | 2,0 s | 2,2 s | 120 ms | 0 |

Tous les seuils sont atteints (85 / 95 / 95 / 90). JavaScript initial : 139,3 + 27,8 Ko compressés
(seuil : 200 Ko). Audit signalé : `unused-javascript`, 93 Kio sur l'accueil, 65 Kio sur le
catalogue et 90 Kio sur la fiche (voir m27 et m47).

## Regard de directeur de création sur les nouveautés

- **Scène du héros recomposée.** Elle tient enfin à toutes les largeurs. Les cartons, ancrés en bas à gauche sous leur arche, et le téléphone, posé dans sa zone à droite, ne se touchent plus, et le petit carton n'apparaît que quand il a la place. À 360 et 768 px, l'image est nette et équilibrée. Ses limites sont celles d'une idée juste mais générique (téléphone, bulles, cartons), et l'écran du téléphone est à moitié vide en grand format (m52). On est passé de « cassé » à « propre ». Un troisième échange de conversation la ferait passer à « mémorable ».
- **Trait unifié à 2,5 px.** C'est le meilleur gain de cohérence du tour : héros, tuiles, cartes et fiche parlent maintenant d'une seule main. En grand format sur la fiche, le trait fin donne une allure de dessin technique élégant, proche des fiches de grandes marques d'électroménager.
- **Motif de famille (FamilyPattern).** Le progrès est net sur le tour 3 : plus de texte, plus d'aplat qui ressemble à un trou, et sept motifs dessinés avec soin, dans la palette. Les écailles (bébé), les chevrons (meubles) et les ondes (électronique) sont réussis. Mais sur un vrai catalogue, où beaucoup d'articles seront des pièces et des accessoires, la répétition à l'identique fait des rangées de papier peint (m50). C'est le prochain chantier si les photos tardent.
- **Reconnaissance des articles (M9).** La règle du nom principal, combinée à la cohérence de famille, est la bonne. Elle est simple à expliquer, elle se trompe rarement, et elle se trompe désormais du côté prudent (le motif plutôt qu'un objet faux). Le journal par article donne à Luciano un moyen concret de vérifier. Restent deux faux positifs sur 47 noms inédits (m49).
- **Chargement à la demande.** C'est une bonne intention, mais elle est mal calibrée : 1,2 Ko gagnés contre un aller-retour réseau sur la page la plus partagée, la fiche (m47). C'est facile à corriger par un préchargement.
- **Impression générale.** Boutique cohérente, sobre et rassurante, au parcours de commande irréprochable, nettement au-dessus d'un gabarit. Il reste des finitions de détail (disque rogné, motifs répétés, écran de téléphone vide), mais plus rien qui nuise à la confiance ou à l'achat.

## Captures

| Capture | Contenu |
| --- | --- |
| `accueil-360.png`, `accueil-1440.png` | Accueil complet, configuration vide, `npm run preview` |
| `heros-360-zoom.png`, `heros-1024-zoom.png`, `heros-1440-zoom.png` | Héros ×2 : scène sans chevauchement (m39 corrigé), repères alignés (m40 corrigé), écran de téléphone vide (m52) |
| `wa-heros-360-zoom.png` | Héros avec les deux CTA (numéro factice) |
| `familles-1024.png` | Tuiles : flèches alignées par rangée (m46 corrigé), trait unifié (m42 corrigé) |
| `catalogue-360.png` | Catalogue complet |
| `fiche-390.png`, `fiche-1440.png`, `fiche-visuel-1440.png` | Fiche GEM-003 ; disque du fond coupé net sous l'étiquette « 4 feux » (m48) |
| `panier-360.png` | Tiroir avec 3 lignes, « À régler à la livraison » (m45 corrigé) |
| `recherche-vide-390.png` | Recherche sans résultat |
| `wa-pied-de-page-1440.png` | Pied de page renseigné : « Carrefour Bastos, Yaoundé » sans doublon (m44 corrigé) |
| `test-catalogue-velos-1440.png`, `test-catalogue-electronique-1440.png` | Catalogue piégé : pièces et dérivés avec le motif de famille (M9 corrigé), répétition des motifs (m50) |
| `test-motifs-et-residus.png` | Les 7 motifs de famille, plus « TV Box Android 4K » → téléviseur et « Congélateur vertical » → congélateur coffre (m49) |
| `test-dessins-matelas-verres.png` | Matelas, lit, biberon, verres (m43 corrigé) et disques rognés sous les étiquettes (m48) |
| `test-selection-1440.png` | « Notre sélection » sur le catalogue piégé : article neutre « Tondeuse à gazon » (m51), disques rognés (m48) |

## Verdict

**Prêt pour validation.** Aucun bloquant, aucun majeur, et toutes les notes sont à 8 ou plus. M9 est
corrigé et généralise bien à des noms inédits, et les 8 mineurs ciblés du tour 3 sont réglés. m27
est à clore.

Les mineurs suivants sont recommandés avant ou juste après la mise en ligne, par ordre de priorité :

1. m47 : précharger les pages catalogue et fiche. C'est une correction de quelques lignes, qui profite au cas le plus fréquent (une fiche ouverte depuis un lien WhatsApp) ;
2. m48 : disque du fond rogné sous l'étiquette, visible sur l'image principale de la fiche ;
3. m49 : quatre expressions à ajouter, avec leurs tests ;
4. m50 et m51 : variété des motifs et sélection de l'accueil, utiles dès l'arrivée du vrai catalogue ;
5. m52 : remplir l'écran du téléphone du héros.
