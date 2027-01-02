# Critique du site vitrine DLEC — tour 3

Relecture du 8 décembre 2026, branche `site-web`, commit `7d010ab` (« site: corrections du tour 2 »).
Le site a été construit, servi puis regardé avec les yeux d'un client exigeant. La référence reste
`inspiration.md` : boutiques primées et sites des grandes marques, variante A « Latérite ».

**Contrainte externe prise en compte.** Aucune photo n'a pu être ajoutée : Unsplash et Pexels sont
inaccessibles depuis cet environnement. Ce point sera signalé à Luciano dans la PR. L'absence de
photo n'est donc pas comptée comme un défaut à corriger dans ce tour. En revanche, la qualité, la
variété et l'impact de la direction illustrée sont jugés sans indulgence.

## Méthode

- `npm ci`, puis `MSYS_NO_PATHCONV=1 VITE_BASE=/AxelorERP/ npm run build` (tsc + vite), `npm run lint` et `tsc --noEmit` : réussis, **sans aucun avertissement**. Le build annonce `[dlec] 0 articles sur 11 sans dessin précis`.
- `npm run preview` doit être lancé avec la même variable (`VITE_BASE=/AxelorERP/ npm run preview`). Sans elle, le serveur d'aperçu sert `index.html` à la place des fichiers JS et de la police, et la page reste blanche. C'est un piège d'outillage, pas un défaut du site, mais il mérite une ligne dans le `README`.
- Les captures du parcours standard ont été faites sur `npm run preview`. Les autres contrôles ont tourné sur un serveur statique qui imite GitHub Pages (`dist` servi sous `/AxelorERP/`, `x` → `x.html`, `404.html` avec le code 404, gzip). Le contrôle `VITE_BASE=/` a été fait sur le même serveur, servi à la racine.
- **Configuration « WhatsApp renseigné »** : le temps d'un build, `config/boutique.json` a reçu un numéro factice `+237 690 00 00 00`, les liens TikTok et Facebook, un téléphone, des horaires, une adresse et un texte de livraison. Le fichier a ensuite été restauré (`git diff` vide).
- **Catalogue piégé** : un `data/catalogue.json` temporaire de 52 articles (six familles plus une famille inconnue `JAR`) a servi à juger le repli neutre (M8). Il contenait :
  - les noms piégés du tour 2 ;
  - des pièces et des articles dérivés (« Siège vélo enfant », « Décodeur TV satellite », « Chaise haute bébé », « Table à langer »…) ;
  - un prix à 0 ;
  - un nom de 85 caractères ;
  - les quatre états de disponibilité.

  Il a été supprimé après le build. `git status` est propre, hors de ce rapport et de ses captures.
- Les règles de `object-types.ts` ont aussi été évaluées hors du navigateur, sur 40 noms réalistes, après compilation du module avec esbuild.
- Playwright 1.49 avec Chrome :
  - captures pleine page à 360, 390, 768, 1024 et 1440 px (accueil, catalogue, fiche GEM-003, panier rempli, recherche vide), dans les trois configurations ;
  - captures zoomées du héros, des chiffres et des tuiles ;
  - relevé de la console, des débordements horizontaux et des cibles tactiles ;
  - parcours fonctionnel scripté ;
  - contrôle des tuiles avec `tiles.mjs` (30 et 35 tuiles).
- axe-core (WCAG 2.0/2.1/2.2 A et AA, plus les bonnes pratiques), parcours au clavier, puis Lighthouse 12 en mode mobile.

## Notes

| Critère | Note | Justification |
| --- | --- | --- |
| Impact visuel | **7/10** | Vrai progrès : le héros raconte enfin la commande WhatsApp et ne répète plus les dessins. Mais sa composition ne tient qu'à 768 px : ailleurs, le téléphone recouvre les cartons. Sur un vrai catalogue, 20 visuels neutres sur 52 donnent une grille à moitié « en attente d'image ». |
| Cohérence de la charte | **8/10** | Palette, typographie, accent réservé à la commande et règle « accent ≤ 10 % » tenus (table et poussette corrigées). Écart : un trait de 2 px dans le héros, environ 3 px sur les cartes et environ 5 px sur les tuiles de familles à 1440 px. |
| Ergonomie mobile | **8/10** | Tuiles en liste sous 640 px : lisibles, plus aucun chevauchement. CTA de 48 px, cibles conformes. Restent des chiffres du héros désalignés à 360 px. |
| Parcours de commande | **9/10** | Filtre, recherche, référence exacte, panier, persistance, barre collante et message WhatsApp sont tous corrects. Le seul défaut qui reste est un libellé (« Payé à la livraison »). |
| Performance | **9/10** | Lighthouse 97 à 98, JavaScript initial de 140,5 Ko compressé, CLS à 0. 96 Kio de JavaScript inutilisé (m27, toujours non traité). |
| Accessibilité | **9/10** | axe : 0 violation dans les trois configurations. Lighthouse 100, clavier complet, focus visible, lien du panier porté à 44 px. |
| Finition | **7/10** | Le héros a des chevauchements à 4 largeurs sur 5. S'y ajoutent les chiffres décalés à 360 px, le nom de la famille répété dans les cartes neutres, « Yaoundé, Yaoundé » dans le pied de page et un dessin de matelas illisible. |

## État des points du tour 2

Vérifié sur le site construit.

| Point | État | Constat au tour 3 |
| --- | --- | --- |
| M7 Titres de familles sous la flèche | **Corrigé** | Sous 640 px, une tuile par ligne (texte à gauche, dessin à droite). Au-delà, des tuiles verticales. `tiles.mjs` ne relève aucun chevauchement titre/flèche, nombre/flèche ni titre/dessin aux 5 largeurs (30 tuiles, et 35 avec la famille « Autres articles »). « Gros électroménager » et « Meubles et décoration » passent sur deux lignes propres. Petit défaut d'alignement : m46 |
| M8 Repli « composition » trompeur | **Corrigé en partie** | Le repli est désormais neutre (couleur et nom de la famille, arche abstraite) : plus aucune composition d'objets. « Pompe à vélo », « Casque vélo », « Fer à repasser », « Climatiseur », « Congélateur », « Matelas », « Housse de chaise » et « Lit parapluie » sont justes ; « Smart TV 55 pouces » donne un téléviseur avec son étiquette ; la famille inconnue donne un colis neutre. Le build journalise la liste des articles sans dessin précis. **Mais** la recherche du mot-clé « n'importe où dans le nom », que j'avais moi-même recommandée au tour 2, était trop large. Elle affiche maintenant l'appareil complet pour ses pièces et ses dérivés : voir **M9** |
| m27 JavaScript inutilisé | **Non traité** | Un seul paquet `index-*.js` de 140,5 Ko compressé ; Lighthouse signale 96 Kio inutilisés sur l'accueil et 98 Kio sur la fiche |
| m28 Dessin de la scène du héros | **Corrigé dans le héros** | Scène remplacée. Le trait fait 2 px à toutes les tailles (`non-scaling-stroke`), et il n'y a plus ni vélo ni étagère. Mais l'écart d'épaisseur se retrouve maintenant sur les tuiles de familles à 1440 px (m42), et la nouvelle scène a ses propres chevauchements (m39) |
| m29 Chaîne et chaise | Corrigé | La chaîne est faite de maillons en diagonale, la chaise d'un dossier en cadre. Les deux se lisent à 360 px |
| m30 Accent trop étendu | Corrigé | Plateau de table en contour avec un petit objet d'accent, liseré de capote sur la poussette |
| m31 Étiquette « 43 pouces » | Corrigé | Bande libre de 28 px : l'étiquette s'arrête 1 px au-dessus du cadre du dessin, et l'objet commence 21 à 35 px plus bas |
| m32 « 0 FCFA à payer en ligne » | Corrigé, mais nouveau défaut | Remplacé par « Paiement / à la livraison ou Mobile Money ». Le mot « Paiement » est affiché comme un chiffre, et il se décale de 20 px à 360 px (m40) |
| m33 Référence et tolérance | Corrigé | « vel-001 », « VEL-001 », « vel 001 » et « gem-002 » donnent chacun 1 article. « frigo », « refrigirateur » et « pousette » restent tolérés |
| m34 Double parenthèse | Corrigé | `(réf. GEM-002, sur commande)` |
| m35 CTA de largeurs différentes à 1024 px | Corrigé | Deux boutons de 274 × 48 px, empilés |
| m36 Lien du nom dans le panier | Corrigé | 82 × 44 et 139 × 44 px |
| m37 Monotonie de l'accueil | Corrigé | Le héros montre une scène de commande, sans aucun dessin des tuiles ni des cartes. La sélection privilégie les articles qui ont un dessin précis. Le rendu reste perfectible : m39, m41 |
| m38 Famille dite trois fois | Corrigé | Avec `?famille=BEB` : titre H1 et puce active, sans ligne « Filtres » |

## Problèmes

Les captures sont dans `site_web/docs/captures/tour-3/`. Le préfixe `wa-` désigne le build avec le
numéro WhatsApp factice, et `test-` le catalogue piégé.

### Bloquants

Aucun.

### Majeurs

**M9. Les pièces, accessoires et articles dérivés affichent l'appareil complet.**
- Pages : catalogue, accueil, fiche, panier. Toutes largeurs. Le défaut ne se voit pas avec `catalogue.sample.json`, mais il touchera le vrai catalogue. La famille « Vélos et pièces » est la plus exposée.
- Capture : `test-dessins-faux-1440.png`.
- Constat : la règle prend le mot-clé placé le plus tôt, **n'importe où** dans le nom. Or en français, l'objet vendu est presque toujours le **premier** nom, et la suite le précise (« Siège *vélo* », « Décodeur *TV* »). Résultats mesurés :

  | Nom de l'article | Dessin affiché |
  | --- | --- |
  | Siège vélo enfant, Béquille vélo, Dérailleur vélo, Rayon de vélo, Porte-bagages vélo, Gourde vélo, Cadre de vélo, Vélo d'appartement | un vélo de ville complet |
  | Chaîne hi-fi (famille Électronique) | une chaîne de vélo |
  | Décodeur TV, Box TV Android, Barre de son TV | un téléviseur |
  | Joint de réfrigérateur, Bac à glaçons réfrigérateur | un réfrigérateur |
  | Hotte de cuisinière | une cuisinière |
  | Tuyau machine à laver | un lave-linge |
  | Verre trempé pour téléphone | deux verres à boire, dont un avec une paille |
  | Table à langer, Plateau de table, Pied de table, Table de nuit | une table |
  | Chaise haute bébé, Tapis de chaise | une chaise de salle à manger |
  | Lit bébé à barreaux | un lit adulte |
  | Ventilateur de plafond | un ventilateur sur pied |

  C'est le défaut M1 du tour 1 (un vélo pour un casque à 14 000 FCFA) qui revient par une autre porte : une béquille à quelques milliers de francs illustrée par un vélo à 85 000. Le journal du build ne l'aide pas à le repérer, car il ne liste que les articles **sans** dessin, jamais ceux dont le dessin est discutable. Une part de la faute revient à la recommandation du tour 2 (« chercher les mots-clés n'importe où dans le nom »), qui était trop large.
- Correction attendue :
  1. **Règle du nom principal** : le mot-clé doit être le premier mot significatif du nom. On saute une courte liste de mots d'introduction (`lot`, `de`, `grand`, `petit`, `smart`, `mini`, `nouveau`, les nombres) ; « Smart TV », « Grand réfrigérateur américain » et « Lot de 6 assiettes » restent ainsi reconnus. Un mot-clé placé plus loin ne donne pas de dessin, et l'article reçoit le visuel neutre.
  2. **Cohérence de famille** : chaque type d'objet n'est accepté que dans sa famille (chaîne et vélo en VEL, téléviseur en ELE, etc.). Hors de sa famille, l'article reçoit le visuel neutre.
  3. Compléter `OTHER_OBJECT_PHRASES` : `chaise haute`, `table à langer`, `verre trempé`, `vélo d'appartement`, `ventilateur de plafond`, `chaîne hi-fi`, `lit bébé` (ou un dessin de lit à barreaux).
  4. Au build, journaliser **aussi** le type choisi pour chaque article reconnu (`VEL-104 « Siège vélo enfant » → vélo`), pour que Luciano puisse relire le résultat sur le vrai catalogue.
  5. Ajouter un test sur la liste de noms ci-dessus.

### Mineurs

| # | Page · largeur | Capture | Constat | Correction attendue |
| --- | --- | --- | --- | --- |
| m27 | Performance | — | Toujours 96 Kio de JavaScript inutilisé et un seul paquet de 140,5 Ko compressé | Charger les pages catalogue et fiche à la demande (`lazy`) |
| m39 | Accueil, héros · 360, 390, 1024, 1440 | `wa-scene-360-zoom.png`, `wa-heros-1024.png`, `wa-heros-1440.png` | La composition de la scène ne tient qu'à 768 px. Ailleurs, le téléphone recouvre le bord droit des cartons et l'étiquette d'expédition, et il cache le petit carton : il disparaît à 360, 390 et 1024 px, et il n'en reste qu'une lamelle à 1440 px. À 360 et 1024 px, le grand carton touche le bord gauche de la carte (2 à 3 px), ce qui fait croire à un recadrage accidentel. C'est le visuel le plus vu du site | Ne plus recadrer le décor en `slice` : placer les cartons dans leur propre SVG ancré à gauche, avec une marge fixe. Réserver une zone libre à droite pour le téléphone. Masquer le petit carton quand la place manque. Ajouter un contrôle Playwright « aucun carton sous le téléphone » aux 5 largeurs |
| m40 | Accueil, héros · 360 | `chiffres-360-zoom.png` | Les trois repères ne sont pas sur la même ligne : « Paiement » est 20 px plus haut que « 6 » et « 100 % », parce que sa légende passe sur deux lignes et que la colonne est remplie par le bas (`flex-col-reverse`). Le mot « Paiement », posé en gros chiffre, sonne faux. Et le premier écran dit quatre fois « paiement à la livraison » : bandeau, paragraphe, pastille de la scène, repère | Aligner les valeurs en haut : `dd` placé avant `dt` avec `order`, sans `flex-col-reverse`. Remplacer le troisième repère par une vraie donnée, ou le retirer. Supprimer la pastille « Paiement à la livraison » de la scène |
| m41 | Catalogue, fiche · toutes (vrai catalogue) | `test-catalogue-1440.png`, `test-fiche-neutre-390.png` | Le visuel neutre écrit le nom de la famille en gros, puis la carte le répète juste en dessous, en méta. Sur la fiche, on le lit trois fois : lien de retour, visuel, puis famille. Avec 20 articles neutres sur 52 (38 %), la grille alterne des dessins sur fond sable et de grands aplats roses ou ocre qui ressemblent à des « image à venir ». M9 en ajoutera d'autres | Retirer le texte du visuel neutre, ou masquer la méta « famille » quand le visuel la donne déjà. Ajouter au motif un petit pictogramme de rayon qui ne représente pas un objet vendable (clé pour les pièces, prise pour l'électronique…). Adoucir le fond (teinte de famille à 50 %) pour qu'il s'accorde avec les tuiles dessinées |
| m42 | Accueil, tuiles · 1024, 1440 | `familles-1440.png` | Les dessins des tuiles de familles ont un trait d'environ 5 px à 1440 px, contre 2 px dans le héros et environ 3 px sur les cartes. On voit trois épaisseurs sur la même page | Plafonner le trait affiché (`vector-effect: non-scaling-stroke` avec un trait fixe de 2,5 à 3 px), comme dans le héros |
| m43 | Catalogue · toutes | `test-dessins-faux-1440.png` | Le dessin « matelas » (rectangle arrondi, points, tirets, petit carré rouge) se lit comme une box Internet ou une multiprise. Les « verres » ont une paille, ce qui convient mal à des verres à vin ou à de la vaisselle | Matelas de profil : bloc épais aux coins arrondis, deux ou trois lignes de capiton, posé au sol. Verres sans paille, avec l'accent sur un liseré |
| m44 | Pied de page · toutes (configuration renseignée) | `wa-pied-de-page-1440.png` | Adresse et ville sont accolées sans contrôle : « Carrefour Bastos, Yaoundé, Yaoundé ». Il est probable que Luciano écrive la ville dans l'adresse | Ne pas ajouter la ville si l'adresse la contient déjà (comparaison sans accents ni casse) |
| m45 | Panier · toutes | `panier-360.png` | « Payé à la livraison ou par Mobile Money. » sous le total : le participe passé peut se lire comme « déjà payé » | « À payer à la livraison ou par Mobile Money. » |
| m46 | Accueil, tuiles · 768, 1024 | `familles-768.png` | Dans une même rangée, la ligne « nombre d'articles + flèche » change de hauteur quand un titre passe sur deux lignes (« Gros électroménager » à 768 px, « Meubles et décoration » à 1024 px) : les flèches ne sont plus alignées | Réserver deux lignes au titre à ces largeurs (`min-h` de 2 lignes), ou caler la ligne du nombre en bas du bloc texte |

## Parcours fonctionnel (build `/AxelorERP/` avec numéro factice, 390 px)

| Étape | Résultat |
| --- | --- |
| Filtre « Vélos et pièces » | 2 articles, URL `?famille=VEL`, `aria-pressed="true"`. Correct |
| Recherche | « velo » 2, « REFRIGERATEUR » 2, « frigo » 2, « refrigirateur » 2, « tele » 1, « tv » 1, « gaziniere » 1, « assiette » 1, « bebe » 1, « 200 l » 1, « chaine » 1, « pousette » 1. « vel-001 », « VEL-001 », « vel 001 » et « gem-002 » donnent 1 article. « refregirateur » (deux fautes) donne 0. L'URL suit la frappe. Correct |
| Tri | Prix croissant : Chaîne de vélo, Lot de 6 assiettes, Marmite 10 L, Chaise. Correct |
| Ajout depuis une carte | Tiroir ouvert, confirmation persistante « « Vélo adulte » a été ajouté à votre panier. ». Correct |
| Fiche GEM-002, quantité 3 | « Total : 720 000 FCFA ». Le bloc d'achat et la barre collante (« 3 × Réfrigérateur 300 L, 720 000 FCFA ») envoient le même message. Après ajout : « Déjà 3 dans votre panier », puis « Ajouter encore ». Correct |
| Panier : +, −, saisie 5, 0, 150 | La saisie 0 revient à 1 et 150 est limitée à 99. Correct |
| Rechargement | Lignes, nom « Awa Test & Fils » et quartier « Bastos #3 » conservés (`dlec-panier-v1`). Libellé du bouton : « Ouvrir le panier, 103 articles, 1 597 000 FCFA ». Correct |
| Retirer | Le focus passe au « Retirer » suivant, puis au titre « Votre panier » quand le panier est vide. Correct |
| Prix à 0 (catalogue piégé) | « Prix sur demande », pas de bouton « Ajouter », et sur la fiche « Demander le prix sur WhatsApp ». Article ignoré dans le panier. Correct |
| Nom de 85 caractères | Trois lignes dans le panier, sans débordement. Correct |
| Configuration vide | Aucun lien `wa.me`, boutons secondaires masqués, fiche et panier en `aria-disabled` avec « Numéro WhatsApp bientôt disponible ». Aucun « undefined », « null » ni « NaN » dans le texte des pages. Correct |
| `VITE_BASE=/` | Accueil, catalogue, `?famille=GEM`, fiche, CTA et cartes fonctionnent, police chargée, liens en `/…`, aucune erreur. Correct |
| Adresse inconnue | Code 404 (serveur type Pages). Correct |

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

Les calculs sont justes, et m34 est corrigé. Sont bien encodés :

- `&` et `#` ;
- les accents ;
- les espaces insécables, fines et normales ;
- les sauts de ligne.

Le lien porte `target="_blank"` et `rel="noopener noreferrer"`.

## Console

**Aucun message** de type `error` ou `warning` sur les pages existantes, dans les trois
configurations et aux cinq largeurs. Cela couvre :

- les 25 captures de `npm run preview` ;
- les 25 captures du build avec numéro factice ;
- les captures du catalogue piégé ;
- le parcours fonctionnel et le contrôle `VITE_BASE=/`.

Les seuls messages relevés viennent d'adresses inexistantes ouvertes volontairement. Ils sont
attendus :

```
Failed to load resource: the server responded with a status of 404 (Not Found) @ http://localhost:4811/AxelorERP/inexistant
Failed to load resource: the server responded with a status of 404 (Not Found) @ http://localhost:4813/AxelorERP/article/GEM-003
```

(GEM-003 n'existe pas dans le catalogue piégé.)

Aucun débordement horizontal, à aucune largeur. Build, `npm run lint` et `tsc --noEmit` : aucune
sortie d'avertissement.

## Accessibilité

- **axe-core** (tags `wcag2a`, `wcag2aa`, `wcag21a`, `wcag21aa`, `wcag22aa`, `best-practice`) sur l'accueil, le catalogue, la fiche GEM-003, la recherche vide, la page 404, le panier rempli et le panier vide. Passages à 390 et 1440 px, dans les trois configurations (vide, numéro factice, catalogue piégé) : **0 violation**.
  - « Incomplets » : `color-contrast`, de 2 à 11 nœuds par page, et jusqu'à 37 sur le catalogue piégé (texte sur les fonds de visuels neutres). Les textes concernés sont en `--ink` sur les teintes de familles : contraste supérieur à 12:1.
- **Clavier** :
  - le lien d'évitement mène au contenu (premier arrêt : « Voir le catalogue ») ;
  - l'ordre de tabulation est logique (logo, navigation, recherche, panier, deux CTA, six tuiles, « Voir tout le catalogue », cartes puis « Ajouter », questions fréquentes, bloc WhatsApp, réseaux, pied de page) ;
  - le focus est visible partout, en accent, en encre ou en `--accent-on-dark` selon le fond ;
  - le tiroir piège le focus, Échap le ferme et le focus revient sur le bouton d'origine ;
  - Entrée dans la recherche garde le focus, et Entrée ouvre les questions fréquentes.
- **Scène du héros** : `aria-hidden="true"`, ce qui convient. Elle ne contient aucun lien ni bouton, et le texte du héros dit la même chose.
- **Cibles tactiles** :
  - boutons de 44 à 48 px, puces de 44 px, lien du nom dans le panier à 44 px (m36 corrigé) ;
  - les noms des cartes (21 à 24 px de haut) sont des liens étirés sur toute la carte, ce qui est conforme ;
  - le champ de quantité fait 40 × 24 px, mais il est placé dans un sélecteur de 44 px, entre deux boutons de 44 × 44.

## Lighthouse mobile

| Page | Serveur | Performance | Accessibilité | Bonnes pratiques | SEO | FCP | LCP | TBT | CLS |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Accueil | `npm run preview` | **97** | **100** | **100** | **100** | 1,8 s | 2,0 s | 120 ms | 0 |
| Accueil (1er passage) | type Pages, gzip | **97** | **100** | **100** | **100** | 1,8 s | 2,0 s | 130 ms | 0 |
| Accueil (2e passage) | type Pages, gzip | **98** | **100** | **100** | **100** | 1,8 s | 2,0 s | 100 ms | 0 |
| Catalogue | type Pages, gzip | **98** | **100** | **100** | **100** | 1,8 s | 2,0 s | 80 ms | 0 |
| Fiche GEM-003 | type Pages, gzip | **98** | **100** | **100** | **100** | 1,8 s | 2,0 s | 80 ms | 0 |

Tous les seuils sont atteints (85 / 95 / 95 / 90). Paquet initial : `index-*.js` 140,5 Ko et
`motion-features-*.js` 27,7 Ko compressés (seuil : 200 Ko). Audits signalés :

- `unused-javascript` (96 Kio, m27) ;
- `uses-long-cache-ttl`, qui dépend du serveur ;
- `max-potential-fid`, de 180 à 190 ms.

## Regard de directeur de création sur les nouveautés

- **Scène « commande WhatsApp » (HeroOrderScene).** C'est la bonne idée de ce tour. La scène raconte en une image le parcours réel du client : il écrit, la boutique répond, le colis part. Elle cite un vrai article avec son vrai prix, ne répète aucun dessin des tuiles, et son trait fin à 2 px lui donne une allure plus adulte que la scène précédente. Elle reste toutefois assez générique : le « téléphone avec bulles de discussion et cartons » se voit sur beaucoup de sites de livraison, et rien n'y évoque la maison ni les familles vendues. Surtout, la composition casse à quatre largeurs sur cinq (m39). À 768 px, où elle respire, elle est réussie : c'est la cible à tenir partout.
- **Visuel neutre (NeutralVisual).** Il est honnête, et c'était l'essentiel : il ne montre plus jamais un objet faux. Mais en l'état, il ressemble à un emplacement d'image vide. Le nom de la famille y est écrit en gros, puis répété juste dessous (m41). Sur un catalogue réel où un tiers des articles ou plus seront neutres, la grille perd sa régularité. Il faut le rendre plus discret et plus « designé » : teinte adoucie, pictogramme de rayon, pas de texte.
- **Tuiles en liste sous 640 px.** C'est la bonne réponse à M7 : texte à gauche, dessin à droite, flèche sur la ligne du nombre, tout se lit d'un coup d'œil, à la manière des rangées de familles d'IKEA. Les hauteurs varient un peu (108 à 120 px) selon que le titre tient sur une ou deux lignes, ce qui reste acceptable.
- **Nouveaux dessins.**
  - Congélateur coffre, climatiseur, lit, fer à repasser, chaîne et chaise : bons, de la même main que les autres.
  - Matelas : illisible (m43).
  - Verres : la paille d'accent est une fantaisie qui ne colle pas à des verres à vin.
  - À 1440 px, les tuiles de familles gardent un trait épais, qui jure désormais avec le trait fin du héros (m42).
- **Impression générale.** Boutique propre, cohérente, rassurante, et au parcours de commande irréprochable : on est nettement au-dessus d'un gabarit. Il manque encore la finition des grandes boutiques : un héros composé au pixel à toutes les largeurs, des visuels de repli qui ne ressemblent pas à des trous, et une illustration toujours juste pour chaque article réel (M9).

## Captures

| Capture | Contenu |
| --- | --- |
| `accueil-360.png` | Accueil complet, configuration vide, `npm run preview` (m40) |
| `wa-accueil-1440.png` | Accueil complet avec numéro factice |
| `wa-heros-1440.png`, `wa-heros-1024.png` | Héros : petit carton caché sous le téléphone, carton collé au bord à 1024 px (m39) |
| `wa-scene-360-zoom.png` | Scène du héros ×2 à 360 px (m39) |
| `chiffres-360-zoom.png` | Repères du héros désalignés (m40) |
| `familles-360.png`, `familles-768.png`, `familles-1440.png` | Tuiles de familles (M7 corrigé, m42, m46) |
| `catalogue-360.png` | Catalogue complet (m29, m31 corrigés) |
| `catalogue-famille-360.png` | `?famille=BEB` (m38 corrigé) |
| `fiche-390.png` | Fiche GEM-003, configuration vide |
| `panier-360.png` | Tiroir avec 3 lignes à 360 × 740 (m36 corrigé, m45) |
| `wa-panier-390.png`, `wa-barre-collante-390.png` | Panier avec nom et quartier, barre collante quantité 3 |
| `recherche-vide-390.png` | Recherche sans résultat |
| `wa-pied-de-page-1440.png` | Bloc WhatsApp et pied de page renseignés (m44) |
| `test-dessins-faux-1440.png` | Catalogue piégé : dessins faux pour les pièces et dérivés, matelas, verres, visuels neutres (M9, m41, m43) |
| `test-catalogue-1440.png` | Grille du catalogue piégé : alternance dessins et visuels neutres (m41) |
| `test-fiche-neutre-390.png` | Fiche d'un article au visuel neutre (m41) |

## Verdict

**À corriger.** Aucun bloquant, un majeur (M9), et deux notes sous 8 : impact visuel et finition.
M7 est corrigé, M8 l'est en partie (le repli neutre est en place, mais la reconnaissance donne de
faux positifs), et 11 mineurs sur 12 du tour 2 sont réglés (m27 reste ouvert).

Priorités du tour suivant :

1. M9 : règle du nom principal, cohérence de famille, journal du type choisi par article, test sur la liste de noms ;
2. m39 et m40 : composition du héros à toutes les largeurs, repères alignés et moins redondants. C'est ce qui manque pour passer l'impact visuel et la finition à 8 ;
3. m41 : visuel neutre plus discret, sans nom répété ;
4. m42, m43 et m46 : trait des tuiles, matelas, alignement des flèches ;
5. m44 et m45 : textes ;
6. m27 si le temps le permet.
