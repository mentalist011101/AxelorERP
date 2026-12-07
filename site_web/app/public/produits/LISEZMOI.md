# Photos des articles

Déposez ici une photo par article, nommée exactement d'après son **code Axelor** :

```
public/produits/VEL-001.webp
public/produits/GEM-002.webp
```

- Format **WebP**, carré (1:1), 800 × 800 px conseillé, 80 Ko au plus.
- Fond clair et uni de préférence, l'article centré.
- Uniquement des photos dont DLEC a les droits (prises par la boutique, ou libres de droits
  avec leur source et leur licence notées dans `site_web/docs/credits.md`). Jamais de photo
  copiée sur un autre site, ni de logo de marque.

Au build, le site liste les fichiers `.webp` de ce dossier : un article qui a sa photo
l'affiche, les autres gardent l'illustration de leur famille. Aucune requête n'est faite pour
une photo absente. Après l'ajout d'une photo, relancez `npm run build` (ou poussez sur la
branche `site-web` : le déploiement reconstruit le site).
