# Retours de Luciano sur le site

Mode d'emploi : ajoute tes retours en bas, sous une date, une ligne par point, avec `- [ ]`. L'agent les coche (`- [x]`) quand ils sont traités, en ajoutant la date et le commit. Il ne supprime jamais un retour.

Préfixes utiles :
- **[Bloquant]** : à corriger avant tout le reste ;
- **[Design]**, **[Contenu]**, **[Fonction]**, **[Mobile]** : pour classer.

Exemple :
```
## 2026-12-10
- [ ] [Design] Le vert de l'accent est trop vif sur mobile, essayer plus sombre.
- [ ] [Fonction] Ajouter le quartier dans le message WhatsApp.
```

---

<!-- Retours ci-dessous -->

## 2026-12-10

**Constat général :** le site est propre et bien construit, mais il manque de vie. Tous les articles sont des dessins au trait sur fond beige : le client ne voit jamais le vrai produit. La priorité est de remplacer ces dessins par de vraies photos, puis d'ajouter du mouvement, sans alourdir le site.

### Photos et vidéos (DLEC)

- [ ] [Bloquant][Contenu] **Photos réelles des articles.**
  - Mon binôme récupère les photos publiées sur la page Facebook de DLEC (le client a accepté d'être cité ; confirmer avec lui l'usage des photos sur le site).
  - Une photo par article, au format `public/produits/<code>.webp` (ex. `VEL-001.webp`) : le composant `ProductVisual` les prend déjà en priorité.
  - Recadrage carré, fond homogène si possible, 1200 px de côté au plus, **moins de 80 Ko** par photo.
  - Les dessins restent en secours pour les articles sans photo.
- [ ] [Design] **Accueil : une vraie image en haut de page.** Remplacer l'illustration des cartons par une photo de la boutique ou des articles phares (ou une courte boucle vidéo muette, voir la règle vidéo plus bas). Garder le titre et le bouton par-dessus ou à côté, lisibles sur mobile.
- [ ] [Contenu] **Section « Vu sur TikTok »**, après « Notre sélection » : 3 ou 4 vidéos de DLEC. C'est le canal où ils vendent le plus, et c'est la preuve sociale qui manque.
  - Afficher **des vignettes** (image fixe + bouton lecture + lien vers le compte TikTok).
  - Le lecteur TikTok n'est chargé **qu'au clic**. Ne jamais charger le script d'intégration TikTok au démarrage : il pèse plus que tout le site.
- [ ] [Design] Les tuiles « Nos familles » : une photo par famille à la place du dessin, avec le même principe de repli.

### Inspiration (des idées à reprendre, pas des designs à copier)

Regarder ces sites pour les **principes**, en restant dans l'identité DLEC. On ne reproduit ni leur mise en page exacte, ni leurs visuels, ni leurs logos.

- [ ] [Design] **apple.com** : de grandes photos produit sur fond calme, très peu de texte, des sections qui se révèlent au défilement, un seul message par écran.
- [ ] [Design] **nike.com** : la grande image d'en-tête avec un titre court et un bouton, des rangées d'articles qui défilent horizontalement (« Les plus demandés »).
- [ ] [Design] **oraimo.com** (électronique pour le marché africain, le plus proche de DLEC) : prix très visibles, badges « Nouveau » et « Promo », bannières de mise en avant, pensé d'abord pour le mobile.
- [ ] [Design] **ikea.com** : les articles montrés **en situation** (un salon, une cuisine) plutôt que seuls, et le prix toujours affiché sur l'image ou juste dessous.
- [ ] [Fonction] **amazon.com** : la carte produit qui répond tout de suite aux questions d'achat (prix, disponibilité, délai de livraison à Yaoundé) ; la recherche bien en évidence.
- [ ] [Contenu] **alibaba.com** : DLEC vend aussi aux revendeurs (client « revendeur » dans l'ERP). Ajouter sur la fiche article un lien « Prix revendeur ou en lot : nous écrire » vers WhatsApp, avec un message pré-rempli différent.

### Mouvement, sans alourdir

- [ ] [Design] Animations légères : survol des cartes (photo qui grossit légèrement), apparition au défilement, compteur ou bandeau défilant des familles. Toujours respecter `prefers-reduced-motion`.
- [ ] [Design] Un peu plus de couleur : garder le fond clair, mais donner à chaque famille sa teinte d'accent sur les tuiles et les badges, pour casser l'effet tout beige.

### Règles de performance (non négociables)

Le site doit rester rapide sur un téléphone moyen en 3G/4G à Yaoundé :
- [ ] [Bloquant][Fonction] **Images :**
  - WebP (ou AVIF), avec `width` et `height` déclarés pour éviter les sauts de page ;
  - `loading="lazy"` sous la ligne de flottaison ;
  - `srcset` pour servir une petite image sur mobile ;
  - l'image d'en-tête **moins de 150 Ko**, préchargée.
- [ ] [Bloquant][Fonction] **Vidéos :**
  - aucune vidéo lourde au chargement ;
  - une boucle d'en-tête éventuelle : MP4 muet, **moins de 1,5 Mo**, `preload="none"` avec image d'attente (`poster`), désactivée si `prefers-reduced-motion` ou connexion lente (`navigator.connection.saveData`) ;
  - TikTok : uniquement au clic.
- [ ] [Bloquant][Fonction] **Budgets inchangés :**
  - JavaScript ≤ 200 Ko gzip (aujourd'hui environ 172 Ko : peu de marge, donc pas de nouvelle bibliothèque lourde) ;
  - Lighthouse mobile ≥ 85 en performance, et les autres seuils de `INSTRUCTIONS.md`.
  - Le critique mesure le poids total de la page d'accueil et le note dans son rapport.
