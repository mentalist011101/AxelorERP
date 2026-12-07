# Critique du site vitrine DLEC — tour 2

Relecture du 8 décembre 2026, branche `site-web`, commit `8d1ccef` (« site: corrections du tour 1 »).
Le site a été construit et servi comme sur GitHub Pages, puis regardé avec les yeux d'un client
exigeant. La référence reste celle d'`inspiration.md` : boutiques primées et sites des grandes
marques, variante A « Latérite ».

## Méthode

- `npm ci`, puis `VITE_BASE=/AxelorERP/ npm run build` (tsc + vite), `npm run lint` et
  `tsc --noEmit` : réussis, **sans aucun avertissement** (l'avertissement de police du tour 1 a
  disparu).
- Piège d'outillage, pas un défaut du site : sous Git Bash, `VITE_BASE=/AxelorERP/` est réécrit en
  `C:/Program Files/Git/AxelorERP/` par la conversion de chemins de MSYS, ce qui produit des liens
  absurdes dans `index.html`. Il faut construire avec `MSYS_NO_PATHCONV=1` (ou depuis PowerShell).
  La CI Linux n'est pas concernée.
- Le build est servi par un petit serveur statique qui imite GitHub Pages : `dist` sous
  `/AxelorERP/`, `x` → `x.html`, et `404.html` avec le code 404 si rien ne correspond.
  `npm run preview` a aussi été lancé pour contrôle (les quatre adresses répondent). Contrôle de
  `VITE_BASE=/` avec le même serveur, servi à la racine.
- État « WhatsApp renseigné » : numéro factice `+237 690 00 00 00`, liens TikTok et Facebook,
  téléphone, horaires, adresse et livraison injectés dans `config/boutique.json` le temps d'un
  build, puis fichier restauré (`git diff` vide).
- **Catalogue d'essai** : pour juger les 16 dessins par type d'objet (le catalogue d'exemple n'en
  montre que 9) et le repli, un `data/catalogue.json` temporaire de 31 articles a été construit
  (un par type, plus des noms réalistes que la table ne reconnaît pas : pompe, casque, fer à
  repasser, climatiseur, matelas…). Il a été supprimé après le build (`git status` propre).
- Playwright 1.49 avec Chrome : captures pleine page à 360, 390, 768, 1024 et 1440 px, captures
  zoomées (×2) du héros et des tuiles, relevé de la console, des débordements horizontaux et des
  cibles tactiles, parcours fonctionnel scripté, frappe rapide avec processeur ralenti. axe-core
  (WCAG 2.0/2.1/2.2 A et AA, plus les bonnes pratiques), parcours au clavier. Lighthouse 12 en mode
  mobile (Chrome sans interface).

## Notes

| Critère | Note | Justification |
| --- | --- | --- |
| Impact visuel | **7/10** | Net progrès : vraie scène dans le héros, tuiles de familles colorées, chaque article a son objet. Mais toujours aucun visuel réel, les mêmes dessins reviennent trois fois sur l'accueil, deux dessins sont faibles (chaîne, chaise) et les tuiles se chevauchent sur mobile : soigné, pas encore « niveau international ». |
| Cohérence de la charte | **8/10** | Palette, typographies, rayons, accent réservé à la commande et apostrophes typographiques tenus. Écarts : accent bien au-delà de 10 % du dessin (plateau de table, capote), trait deux fois plus épais dans le héros que sur les cartes. |
| Ergonomie mobile | **7/10** | Bandeau, CTA, recherche, puce active et retour en haut corrigés. En revanche, les titres de familles passent sous la flèche à 360, 390 et 768 px, juste sous le héros. |
| Parcours de commande | **9/10** | Barre collante juste (3 × …), « sur commande » dans le panier et le message, focus après retrait, persistance correcte. Restent une double parenthèse dans le message et une recherche par référence qui renvoie deux articles. |
| Performance | **9/10** | Lighthouse 95 à 98, JavaScript initial de 138,8 Ko compressé, CLS à 0. 95 Kio de JavaScript inutilisé (m27 non traité) et un TBT de 100 à 210 ms sur l'accueil selon les passages. |
| Accessibilité | **9/10** | axe : 0 violation, Lighthouse 100, clavier complet, focus visible, cibles du fil d'Ariane corrigées. Le lien du nom d'article dans le panier fait 26 px de haut. |
| Finition | **7/10** | Chevauchements dans les tuiles, étiquette « 43 pouces » posée sur le téléviseur, « 0 FCFA à payer en ligne » ambigu, CTA empilés de largeurs différentes à 1024 px. |

## État des points du tour 1

Vérifié sur le site construit, pas sur la seule lecture du code.

| Point | État | Constat au tour 2 |
| --- | --- | --- |
| M1 Illustrations trompeuses | **Corrigé sur le catalogue d'exemple, pas sur un vrai catalogue** | Les 11 articles d'exemple ont le bon objet (chaîne, cuisinière, enceinte, assiettes). Mais le repli « composition de famille » montre encore des objets précis et faux pour tout nom non reconnu : voir **M8** |
| M2 Accueil sans image forte | **Partiel** | La mosaïque est remplacée par une scène unique, et les familles sont devenues de grandes tuiles colorées. Mais il n'y a toujours aucune photo, et les mêmes dessins (vélo, réfrigérateur, téléviseur, marmite, poussette) reviennent dans le héros, les tuiles puis « Notre sélection » (m37) |
| M3 Bandeau à 360 px | Corrigé | Une ligne : « Livraison à Yaoundé · Paiement à la livraison » |
| M4 CTA du héros à 1024 px | Corrigé | Boutons empilés, chacun sur une ligne (`wa-heros-1024.png`). Largeurs inégales : m35 |
| M5 Barre collante | Corrigé | Quantité 3 choisie : la barre affiche « 3 × Réfrigérateur 300 L, 720 000 FCFA », et son lien envoie `3 × 240 000 FCFA = 720 000 FCFA` (`wa-barre-collante-390.png`) |
| M6 Caractères perdus | Corrigé | « poussette enfant » et « réfrigérateur » restent intacts à ×1, ×4 et ×6 de ralentissement, avec 0 à 80 ms entre les touches. L'adresse suit, et le bouton Précédent restaure le champ |
| m1 Mots orphelins | Corrigé | H1 à 360 px, H2 « Pourquoi commander chez DLEC Company » et « Écrivez-nous » sans césure. Exception : « Meubles / et / décoration » dans la tuile à 360 px (M7) |
| m2 Unités orphelines | Corrigé | « 200 L », « 16 pouces », « 7 kg » restent groupés |
| m3 Placeholder tronqué | Corrigé | « Rechercher un article » |
| m4 Puce active hors écran | Corrigé | `?famille=BEB`, `MEU`, `GEM` : puce entièrement visible à 360 px |
| m5 Bouton « aucun résultat » | Corrigé | « Demander sur WhatsApp », une ligne, 48 px |
| m6 Étiquettes de mesure | Corrigé, rechute mineure | Étiquette en haut à gauche, mais elle recouvre le coin du téléviseur à 360 et 390 px (m31) |
| m7 Boutons WhatsApp morts | Corrigé | Sans numéro, le héros, le bloc final et la recherche vide n'affichent plus de bouton grisé. La fiche et le panier gardent la version désactivée |
| m8 Rythme vertical | Corrigé | Écart unique de 64 px entre les blocs de l'accueil |
| m9 « Pourquoi commander » | Corrigé | Pictogramme à gauche du titre : environ 380 px au lieu de 800 à 360 px |
| m10 Mosaïque décentrée à 768 px | Corrigé | Scène sur toute la largeur du contenu |
| m11 Fiche, famille en double et visuel haut | Corrigé (le développeur l'annonçait partiel) | La famille n'apparaît qu'une fois au-dessus du nom. À 768 px, la fiche passe en deux colonnes avec un visuel 4:3, et le prix et le bloc d'achat sont visibles d'emblée |
| m12 « Sur commande » perdu | Corrigé | Puce « Sur commande » dans la ligne du panier, « (sur commande) » dans le message. Forme du message : m34 |
| m13 Panier trop haut | Corrigé | Lignes de 132 à 157 px au lieu d'environ 210. Total et bouton visibles. Les champs nom et quartier demandent encore un défilement à 360 × 740, ce qui est acceptable |
| m14 Focus après « Retirer » | Corrigé | Le focus passe sur le bouton « Retirer » suivant, puis sur le titre « Votre panier » quand le panier est vide |
| m15 Entrée dans la recherche | Corrigé | Le focus reste dans `#recherche` au clavier d'ordinateur |
| m16 Lien de retour de 19 px | Corrigé | 161 × 44 px |
| m17 Double `aria-current` | Corrigé | Un seul lien courant (« Vélos et pièces ») sur `?famille=VEL` |
| m18 Nom accessible du logo | Corrigé | Plus d'`aria-label` : texte masqué « , accueil ». L'audit Lighthouse ne le signale plus |
| m19 Lien du logo sans barre finale | Corrigé | `href="/AxelorERP/"` |
| m20 Avertissement au build | Corrigé | Aucun avertissement, aux deux bases |
| m21 Défilement conservé | Corrigé | Nouvelle adresse chargée en haut de page (`scrollY` = 0) |
| m22 Synonymes et fautes | Corrigé | « frigo » donne 2, « refrigirateur » 2, « tele » 1, « tv » 1, « gaziniere » 1, « pousette » 1. Effet de bord : m33 |
| m23 Apostrophes | Corrigé | Aucune apostrophe droite dans le texte visible de l'accueil, du catalogue, de la fiche, de la recherche vide et de la page 404 |
| m24 Pied de page pauvre | Corrigé | Colonnes Familles et Commander, mention de paiement, réseaux quand ils sont renseignés |
| m25 « 11 articles » | Corrigé | Remplacé par « 6 familles ». Le troisième chiffre pose un nouveau problème : m32 |
| m26 `LISEZMOI.md` publié | Corrigé | Absent de `dist` |
| m27 JavaScript inutilisé | **Non traité** (annoncé) | Toujours 95 Kio sur l'accueil et 97 Kio sur la fiche |

## Problèmes

Les captures sont dans `site_web/docs/captures/tour-2/`. Le préfixe `wa-` désigne le build avec le
numéro WhatsApp factice, et `test-` le catalogue d'essai de 31 articles.

### Bloquants

Aucun.

### Majeurs

**M7. Titres de familles recouverts par la flèche, sur mobile et sur tablette.**
- Page : accueil, section « Nos familles ». Largeurs : 360, 390 et 768 px.
- Captures : `familles-360-zoom.png`, `familles-768-zoom.png`, `accueil-360.png` (juste sous le héros).
- Constat, mesuré :
  - « électroménager » est un seul mot plus large que la colonne de titre (135 px pour 126 px à 360, 187 pour 184 à 768). Il déborde sous la pastille de la flèche, qui le recouvre en partie à 360, 390 et 768 px ;
  - à 360 px, la flèche recouvre aussi « Électronique » : on lit « Électroniqu… » sous un disque blanc translucide ;
  - toujours à 360 px, le titre « Meubles / et / décoration » occupe trois lignes, avec « et » seul.

  C'est le premier bloc après le héros. Sur le téléphone de la plupart des clients, il donne une impression de mise en page cassée.
- Correction attendue :
  - libérer toute la largeur pour le titre : placer la flèche en bas à droite de la tuile, au-dessus de l'illustration, ou sur la ligne du nombre d'articles ;
  - sous 400 px, ramener le titre à 16 ou 17 px ;
  - ajouter un test Playwright qui vérifie, à 360, 390 et 768 px, que le texte du titre ne croise pas la pastille (`scrollWidth <= clientWidth`).

**M8. Le repli « composition de famille » montre des objets faux dès que le nom n'est pas dans la table de 16 mots-clés.**
- Pages : catalogue, accueil, fiche, panier. Toutes largeurs. Le défaut ne se voit pas avec `catalogue.sample.json`, mais il apparaîtra dès que `catalogue.json` (le vrai catalogue Axelor) sera utilisé.
- Captures : `test-repli-composition-1024.png`, `test-16-dessins-1440.png`.
- Constat avec le catalogue d'essai :

  | Article | Dessin affiché |
  | --- | --- |
  | « Fer à repasser », « Télécommande universelle » | un téléviseur et une enceinte |
  | « Pompe à vélo », « Casque vélo adulte » | un vélo complet et une chaîne |
  | « Climatiseur split 12000 BTU », « Congélateur coffre 250 L » | réfrigérateur, cuisinière et lave-linge |
  | « Matelas 2 places », « Housse de chaise » | une chaise et une plante |
  | « Lit parapluie » | une poussette et un biberon |

  « Smart TV 55 pouces » n'est pas reconnu, parce que le mot principal est « smart ». Il reçoit donc la composition, et son étiquette « 55 pouces » disparaît. C'est exactement le défaut M1 du tour 1 (un vélo pour un casque à 14 000 FCFA), déplacé vers les articles réels. DLEC importe bien plus de types d'objets que 16 : une part importante du vrai catalogue sera concernée.
- Correction attendue :
  - le repli doit être réellement neutre : tuile de la couleur de la famille avec un motif abstrait ou un pictogramme de rayon (pas un objet vendable), et le nom de la famille. Le colis neutre déjà prévu pour les familles inconnues convient aussi ;
  - chercher les mots-clés n'importe où dans le nom, et pas seulement au début : « Smart TV », « Grand réfrigérateur américain » ;
  - ajouter quelques types fréquents chez DLEC (congélateur, climatiseur, fer à repasser, matelas, lit) ou les rattacher explicitement au repli neutre ;
  - au build, journaliser la part d'articles sans dessin précis (`[dlec] 12 articles sur 80 sans dessin précis`), pour que Luciano voie l'effet sur le vrai catalogue.

### Mineurs

| # | Page · largeur | Capture | Constat | Correction attendue |
| --- | --- | --- | --- | --- |
| m27 | Performance | — | Toujours 95 Kio de JavaScript inutilisé sur l'accueil. TBT de l'accueil entre 100 et 210 ms selon les passages (score de 95 à 98) | Charger les pages catalogue et fiche à la demande (`lazy`) |
| m28 | Accueil, héros · toutes | `wa-heros-1440.png`, `wa-heros-1024.png` | Défauts de dessin de la scène : la roue arrière du vélo mord sur le coin bas du réfrigérateur, et les traits se confondent ; l'étagère murale a deux « pieds » tournés vers le bas et ressemble à un banc qui flotte ; le trait fait environ 5 px à 1440 contre 2 px sur les cartes, ce qui alourdit la scène sur grand écran | Décaler le vélo d'une dizaine d'unités, ou le passer devant avec un fond plein ; dessiner des équerres accrochées au mur ; limiter l'épaisseur du trait affiché (`vector-effect: non-scaling-stroke` avec une épaisseur fixe, ou un trait de 2 unités dans le héros) |
| m29 | Catalogue, accueil · toutes | `test-16-dessins-1440.png`, `catalogue-360.png` | Deux dessins ne se lisent pas : la « Chaîne de vélo » ressemble à une chenille ou à un tapis roulant (ovale pointillé avec un bloc rouge), et la « Chaise », réduite à un montant penché avec un petit crochet, évoque un tabouret de bar ou un portemanteau. La chaîne figure en plus dans « Notre sélection » | Chaîne : quatre ou cinq maillons en huit, en diagonale. Chaise : dossier en cadre (deux montants et une traverse) |
| m30 | Dessins · toutes | `test-16-dessins-1440.png` | Règle « accent ≤ 10 % du dessin » non tenue : le plateau de table est entièrement terre cuite, et la capote de la poussette fait environ 20 % du dessin. Ce sont les deux taches de couleur les plus fortes du catalogue | Accent réduit à un petit détail (bord de plateau ou vase ; liseré ou petit aplat de capote) |
| m31 | Catalogue, accueil (« Notre sélection ») · 360, 390 | `etiquette-tv-360.png` | L'étiquette « 43 pouces » recouvre le coin haut gauche du téléviseur. L'objet est collé au bord haut, avec une bande vide en bas | Descendre et réduire légèrement le téléviseur dans son cadre (centrage optique), ou réserver une bande haute libre de 28 px sous l'étiquette |
| m32 | Accueil, héros · toutes | `accueil-360.png` | Le chiffre « 0 FCFA à payer en ligne » peut se lire « gratuit », ou faire penser à une astuce | Libellé direct : « À la livraison / paiement » ou « Mobile Money / ou espèces à la livraison » |
| m33 | Catalogue | — | La recherche « vel-001 » renvoie 2 articles (VEL-001 et VEL-002) : la tolérance d'une faute s'applique aussi aux références. Or un client qui recopie une référence reçue sur WhatsApp attend un seul article | Pas de tolérance sur les mots qui contiennent des chiffres ; une référence exacte prime sur le reste |
| m34 | Message WhatsApp | — | `• Réfrigérateur 300 L (réf. GEM-002) (sur commande)` : deux parenthèses à la suite | `(réf. GEM-002, sur commande)` |
| m35 | Accueil, héros · 1024 | `wa-heros-1024.png` | CTA empilés de largeurs différentes (198 et 274 px) : le bloc paraît bancal | Même largeur pour les deux (`w-full max-w-xs`), ou côte à côte en élargissant la colonne de texte |
| m36 | Panier · toutes | `panier-360.png` | Le nom d'article est un lien de 26 px de haut, sous la cible de 44 px des instructions | `min-h-11 inline-flex items-center`, ou un seul lien pour la vignette et le nom |
| m37 | Accueil · toutes | `wa-accueil-1440.png` | Monotonie : les mêmes dessins apparaissent dans le héros, les tuiles de familles puis « Notre sélection ». Toujours aucune photo alors que les instructions l'autorisent pour le héros et les familles. C'est le principal frein à l'impact visuel | Donner au héros un visuel distinct des vignettes : photo libre de droits créditée (intérieur, livraison), ou scène d'une autre nature (livraison devant une porte, carton ouvert). Choisir pour « Notre sélection » les articles les plus lisibles |
| m38 | Catalogue filtré · 360 | `catalogue-360.png` | Avec `?famille=BEB`, la famille est dite trois fois : titre H1, puce active, puis pastille « Filtres : Bébé et enfants × » | Réserver la ligne « Filtres » à la recherche texte, ou la masquer quand seul le filtre de famille est actif |

## Parcours fonctionnel (build `/AxelorERP/` avec numéro factice, 390 px)

| Étape | Résultat |
| --- | --- |
| Filtre « Vélos et pièces » | 2 articles, URL `?famille=VEL`, `aria-pressed="true"`. Correct |
| Recherche | « velo » 2, « REFRIGERATEUR » 2, « frigo » 2, « refrigirateur » 2, « tele » 1, « tv » 1, « gaziniere » 1, « 200 l » 1, « chaine » 1, « pousette » 1. Correct. « vel-001 » donne 2 au lieu de 1 (m33). L'URL suit après la pause de frappe |
| Frappe rapide (M6) | Aucune perte de caractère, jusqu'à ×6 de ralentissement |
| Tri | Prix croissant : Chaîne de vélo, Lot de 6 assiettes, Marmite 10 L, Chaise. Correct |
| Ajout depuis une carte | Tiroir ouvert, confirmation persistante « « Vélo adulte » a été ajouté à votre panier. ». Correct |
| Fiche GEM-002, quantité 3 | « Total : 720 000 FCFA ». Le bloc d'achat et la barre collante envoient tous deux `3 × 240 000 FCFA`. Après ajout : « Déjà 3 dans votre panier », puis « Ajouter encore ». Correct |
| Panier : +, −, saisie 5, 0, 150 | La saisie 0 revient à 1 et 150 est limitée à 99. Correct |
| Retirer | Le focus passe au « Retirer » suivant, puis au titre du tiroir quand le panier est vide. Correct |
| Rechargement | Lignes, nom « Awa Test & Fils » et quartier « Bastos #3 » conservés (`dlec-panier-v1`). Libellé du bouton : « Ouvrir le panier, 103 articles, 1 597 000 FCFA ». Correct |
| Configuration vide | Aucun lien `wa.me`, boutons secondaires masqués, fiche et panier en `aria-disabled` avec « Numéro WhatsApp bientôt disponible ». Correct |
| Retour arrière | Recherche « velo », ouverture d'un article, Précédent : champ « velo », `?q=velo`, 2 articles. Correct |
| `VITE_BASE=/` | Accueil, catalogue, `?famille=GEM`, fiche, CTA et cartes fonctionnent, police chargée, liens en `/…`, aucune erreur. Correct |
| Adresse inconnue | Code 404 (serveur type Pages). Correct |

### Lien WhatsApp du panier (numéro factice)

```
https://wa.me/237690000000?text=Bonjour%20DLEC%20Company%2C%20je%20souhaite%20commander%20%3A%0A%0A%E2%80%A2%20V%C3%A9lo%20adulte%20(r%C3%A9f.%20VEL-001)%0A%20%201%20%C3%97%2085%E2%80%AF000%C2%A0FCFA%20%3D%2085%E2%80%AF000%C2%A0FCFA%0A%E2%80%A2%20R%C3%A9frig%C3%A9rateur%20300%20L%20(r%C3%A9f.%20GEM-002)%20(sur%20commande)%0A%20%203%20%C3%97%20240%E2%80%AF000%C2%A0FCFA%20%3D%20720%E2%80%AF000%C2%A0FCFA%0A%E2%80%A2%20Marmite%2010%20L%20(r%C3%A9f.%20VAI-001)%0A%20%2099%20%C3%97%208%E2%80%AF000%C2%A0FCFA%20%3D%20792%E2%80%AF000%C2%A0FCFA%0A%0ATotal%20%3A%201%E2%80%AF597%E2%80%AF000%C2%A0FCFA%0A%0ANom%20%3A%20Awa%20Test%20%26%20Fils%0AQuartier%20%3A%20Bastos%20%233%0A%0AMerci%20de%20me%20confirmer%20la%20disponibilit%C3%A9%20et%20la%20livraison.
```

Message décodé :

```
Bonjour DLEC Company, je souhaite commander :

• Vélo adulte (réf. VEL-001)
  1 × 85 000 FCFA = 85 000 FCFA
• Réfrigérateur 300 L (réf. GEM-002) (sur commande)
  3 × 240 000 FCFA = 720 000 FCFA
• Marmite 10 L (réf. VAI-001)
  99 × 8 000 FCFA = 792 000 FCFA

Total : 1 597 000 FCFA

Nom : Awa Test & Fils
Quartier : Bastos #3

Merci de me confirmer la disponibilité et la livraison.
```

Les calculs sont justes. `&`, `#`, les accents, les espaces insécables et les sauts de ligne sont
encodés. Le lien porte `target="_blank"` et `rel="noopener noreferrer"`. Seul défaut : la double
parenthèse (m34).

## Console

Aucune erreur ni aucun avertissement, mot pour mot : **aucun message** de type `error` ou
`warning`. Cela couvre :

- les 25 captures (5 pages × 5 largeurs) en configuration vide ;
- les 9 captures du build avec numéro factice ;
- le parcours fonctionnel, la frappe ralentie et le contrôle `VITE_BASE=/`.

Aucune réponse HTTP en erreur hors des adresses inexistantes ouvertes volontairement. Aucun
débordement horizontal détecté, à aucune largeur.

Build : aucun avertissement, ni avec `/AxelorERP/` ni avec `/`. `npm run lint` et `tsc --noEmit` :
aucune sortie.

## Accessibilité

- **axe-core** (tags `wcag2a`, `wcag2aa`, `wcag21a`, `wcag21aa`, `wcag22aa`, `best-practice`) sur
  l'accueil, le catalogue, la fiche GEM-003, la recherche vide, la page 404, le panier rempli et le
  panier vide, à 390 et 1440 px, dans les deux configurations : **0 violation**.
  - « Incomplets » : `color-contrast`, de 1 à 8 nœuds par page (texte sur fonds composés). Contrôle manuel : le texte secondaire `#57534E` sur les six fonds de tuiles donne de 5,85:1 à 6,11:1, ce qui est conforme.
  - Les chiffres des étapes (`#8C857B`, 39 px, sur blanc) font environ 3,6:1, ce qui suffit pour du grand texte.
- **Clavier** :
  - le lien d'évitement mène au contenu ;
  - l'ordre de tabulation est logique (logo, navigation, recherche, panier, CTA, six tuiles, cartes puis « Ajouter », questions fréquentes, pied de page) ;
  - le focus est visible partout (accent, encre ou `--accent-on-dark` selon le fond) ;
  - le tiroir piège le focus, Échap le ferme et le focus revient sur le bouton d'origine ;
  - Entrée dans la recherche garde le focus ; Entrée ouvre les questions fréquentes.
- **Cibles tactiles** : boutons de 44 à 48 px, puces de 44 px, lien de retour de 44 px. Seule
  exception : le nom d'article dans le panier (26 px, m36). Les noms des cartes (24 px) sont des
  liens étirés sur toute la carte, ce qui est conforme.

## Lighthouse mobile (build `/AxelorERP/`, serveur local avec gzip)

| Page | Performance | Accessibilité | Bonnes pratiques | SEO | FCP | LCP | TBT | CLS |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Accueil (1er passage) | **95** | **100** | **100** | **100** | 1,8 s | 2,0 s | 210 ms | 0 |
| Accueil (2e passage) | **98** | **100** | **100** | **100** | 1,8 s | 2,0 s | 100 ms | 0 |
| Catalogue | **98** | **100** | **100** | **100** | 1,8 s | 2,0 s | 90 ms | 0 |
| Fiche GEM-003 | **97** | **100** | **100** | **100** | 1,8 s | 2,0 s | 120 ms | 0 |

Tous les seuils sont atteints (85 / 95 / 95 / 90). JavaScript chargé sur l'accueil :
`index-*.js` 136 Kio et `motion-features-*.js` 27 Kio transférés. Le build annonce 138,8 Ko
compressés pour le paquet initial (seuil : 200 Ko). Audits signalés : `unused-javascript` (95 Kio,
m27) et `uses-long-cache-ttl` (dépend du serveur). Comme au tour 1, `og:url` et `og:image` restent
absents du build local, faute de `SITE_URL` : à contrôler sur le site déployé.

## Regard de directeur de création sur les nouveautés

- **Scène du héros.** Bonne idée, cohérente avec la charte : un intérieur où chaque famille a sa place, une seule couleur d'accent, un sol et un tapis pour la profondeur. Elle reste au niveau d'un jeu d'icônes posé dans une pièce : objets juxtaposés sans interaction ni lumière, un chevauchement maladroit vélo-réfrigérateur, une étagère qui flotte, un trait très épais en grand format (m28). Lisible à 360 px, plus faible à 1440 px, où l'épaisseur du trait la rend enfantine.
- **Tuiles de familles.** C'est la meilleure amélioration du tour : six teintes chaudes bien choisies, contrastes conformes, et des compositions qui disent le rayon d'un coup d'œil. Elles sont gâchées sur mobile par le chevauchement de la flèche (M7). À 1440 px, les dessins sont petits et poussés en bas des tuiles, avec une grande bande vide au milieu.
- **Les 16 dessins.** Même main, même trait, même sol, même ombre : la cohérence est réelle. Neuf à dix dessins sont bons (vélo, réfrigérateur, cuisinière, lave-linge, ventilateur, téléviseur, enceinte, marmite, poussette, biberon). La roue et la plante sont correctes. La chaîne et la chaise ne se lisent pas (m29), et la table et la poussette dépassent la règle d'accent (m30). À 360 px, tous restent lisibles sauf la chaîne.
- **Impression générale.** Boutique propre, cohérente et rassurante, nettement au-dessus d'un gabarit amateur. Ce n'est pas encore « niveau international » : sans un vrai visuel (photo ou scène plus ambitieuse) et tant que les mêmes dessins tournent en boucle, l'accueil manque d'un moment fort.

## Captures

| Capture | Contenu |
| --- | --- |
| `accueil-360.png` | Accueil complet, configuration vide (M7, m32) |
| `familles-360-zoom.png`, `familles-768-zoom.png` | Tuiles de familles ×2 (M7) |
| `wa-heros-1024.png`, `wa-heros-1440.png` | Héros avec numéro factice (M4 corrigé, m28, m35) |
| `wa-accueil-1440.png` | Accueil complet avec numéro factice (m37) |
| `catalogue-360.png` | Catalogue complet (m29) |
| `fiche-390.png`, `fiche-768.png` | Fiche GEM-003 (m11 corrigé) |
| `panier-360.png` | Tiroir avec 3 lignes à 360 × 740 (m13 corrigé, m36) |
| `recherche-vide-360.png` | Recherche sans résultat, configuration vide (m7 corrigé) |
| `wa-barre-collante-390.png` | Barre collante, quantité 3 (M5 corrigé) |
| `wa-panier-390.png` | Panier rempli avec nom et quartier |
| `etiquette-tv-360.png` | Étiquette sur le téléviseur (m31) |
| `test-16-dessins-1440.png` | Catalogue d'essai de 31 articles : les 16 dessins et le repli (M8, m29, m30) |
| `test-repli-composition-1024.png` | Huit articles non reconnus et leur dessin faux (M8) |

## Verdict

**À corriger.** Aucun bloquant, mais deux majeurs (M7, M8), et trois notes sous 8 : impact
visuel, ergonomie mobile et finition. Les six majeurs du tour 1 sont corrigés, M2 en partie, et 26
mineurs sur 27 sont réglés. Le site a nettement progressé.

Priorités du tour suivant :

1. M7 (tuiles de familles sur mobile) ;
2. M8 (repli réellement neutre, mots-clés cherchés dans tout le nom) ;
3. m37 et m28 (un visuel fort et distinct pour le héros) : c'est ce qui manque pour passer l'impact visuel à 8 ;
4. m29, m30 et m31 (dessins) ;
5. m32, m33 et m34 (textes et message) ;
6. m27 si le temps le permet.
