# Photos des articles

Déposez une photo par article dans `site_web/app/public/produits/` (créez le dossier s'il
n'existe pas), nommée exactement d'après son **code Axelor** :

```
site_web/app/public/produits/VEL-001.webp
site_web/app/public/produits/GEM-002.webp
```

- Format **WebP**, carré (1:1), 800 × 800 px conseillé, 80 Ko au plus.
- Fond clair et uni de préférence, l'article centré.
- Uniquement des photos dont DLEC a les droits (prises par la boutique, ou libres de droits
  avec leur source et leur licence notées dans `site_web/docs/credits.md`). Jamais de photo
  copiée sur un autre site, ni de logo de marque.

Au build, le site liste les fichiers `.webp` de ce dossier : un article qui a sa photo
l'affiche ; les autres gardent leur dessin (type d'objet reconnu dans le nom, voir
`app/src/data/object-types.ts`), sinon un visuel neutre aux couleurs de leur famille, sans objet.
Aucune requête n'est faite pour une photo absente. Le build affiche la liste des articles sans
dessin précis (`[dlec] N articles sur M sans dessin précis`) : ce sont eux qui gagnent le plus à
recevoir une photo. Après l'ajout d'une photo, relancez `npm run build` (ou poussez sur la
branche `site-web` : le déploiement reconstruit le site).

Ce mode d'emploi est rangé dans `docs/` et non dans `public/produits/`, pour ne pas être publié
avec le site.
