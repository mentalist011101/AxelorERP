# Crédits et licences — site vitrine DLEC

Ce fichier recense tout ce qui, dans le site, n'a pas été écrit pour lui. À tenir à jour à chaque
ajout de police, d'image ou de photo.

## Police

| Élément | Source | Licence | Fichier dans le dépôt |
| --- | --- | --- | --- |
| **Bricolage Grotesque** (titres), © 2022 The Bricolage Grotesque Project Authors | Dépôt Google Fonts : https://github.com/google/fonts/tree/main/ofl/bricolagegrotesque (projet d'origine : https://github.com/ateliertriay/bricolage) | **SIL Open Font License 1.1** (texte complet dans `site_web/app/public/fonts/OFL.txt`) | `site_web/app/public/fonts/bricolage-grotesque-latin.woff2` |

- Fichier auto-hébergé (aucune requête vers Google au chargement du site) : sous-ensemble
  « latin » (couvre le français, guillemets et espaces insécables compris), axe de graisse
  variable 600 à 800, taille optique fixée à 48. Poids : 42 Ko. Il a été téléchargé une seule fois
  depuis l'API Google Fonts, qui distribue cette police sous la même licence OFL.
- Le texte courant utilise la police du système (aucun téléchargement).

## Illustrations et pictogrammes

| Élément | Auteur | Licence |
| --- | --- | --- |
| Dessins d'objets (vélo, chaîne, pneu, réfrigérateur, congélateur, cuisinière, machine à laver, climatiseur, ventilateur, fer à repasser, téléviseur, enceinte, marmite, assiettes, verres, chaise, table, lit, matelas, plante, poussette, biberon, colis), `site_web/app/src/components/illustrations/objects.tsx` | Créations originales pour ce site | Propriété du projet |
| Compositions des familles (`illustrations/FamilyIllustration.tsx`), motifs géométriques des familles pour les articles sans dessin précis (`illustrations/FamilyPattern.tsx`) et scène de commande du héros, cartons et téléphone (`home/HeroOrderScene.tsx`) | Créations originales pour ce site | Propriété du projet |
| Pictogrammes d'interface (panier, recherche, bulle de discussion, camion, portefeuille…), `site_web/app/src/components/icons.tsx` | Créations originales pour ce site | Propriété du projet |
| Favicon `site_web/app/public/favicon.svg` et image d'aperçu `site_web/app/public/og-image.png` | Créations originales pour ce site (l'image d'aperçu assemble les illustrations ci-dessus) | Propriété du projet |

La bulle de discussion du bouton de commande est un dessin générique : ce n'est **pas** le logo
de WhatsApp. Le site n'utilise aucun logo de marque (WhatsApp, TikTok, Facebook ou marques
d'articles) : les réseaux sont cités en toutes lettres.

## Photos

Aucune photo publiée pour l'instant.

**Retours du 10/12.** Les photos viendront de DLEC (page Facebook de la boutique, photos prises en
boutique). Le binôme les prépare avec `npm run photos` (mode d'emploi :
`site_web/docs/photos-produits.md`), mais elles restent hors du dépôt (`.gitignore`) tant que
DLEC n'a pas confirmé par écrit leur usage sur le site. À l'accord, noter ici : source (« photos
DLEC COMPANY SARL, page Facebook »), date de l'accord et personne qui l'a donné. Les photos de
test des tours de développement étaient synthétiques (dégradés et texte « TEST » générés par
sharp), jamais commitées.

**Tour 3 (critique 2, m37).** La consigne était d'ajouter une photographie d'ambiance libre de
droits pour le héros (Unsplash ou Pexels), avec une licence vérifiée sur la page de la photo.
Ce n'a pas été possible depuis l'environnement de développement : les pages des deux sites
renvoient une vérification anti-robot (Unsplash : code 401 sur une page de contrôle ; Pexels :
code 403), si bien que ni l'auteur ni la licence d'une photo précise n'ont pu être relus sur sa
page. Une image dont la source et la licence ne sont pas vérifiées n'a pas sa place dans un dépôt
public : aucune photo n'a donc été ajoutée.

À la place, le héros montre une scène d'une autre nature que les vignettes (cartons de livraison
et conversation de commande sur un téléphone, `home/HeroOrderScene.tsx`) : l'accueil ne répète
plus les mêmes dessins trois fois. Pour ajouter plus tard une photo d'ambiance, la relever à la
main sur unsplash.com ou pexels.com, noter ci-dessous l'auteur, l'adresse de la page, la licence
et la date, puis l'optimiser en WebP (640, 1024 et 1600 px de large, environ 100 Ko au plus pour
la version mobile).

Les photos d'articles iront dans `site_web/app/public/produits/` (mode d'emploi :
`site_web/docs/photos-produits.md`). Toute photo ajoutée doit être listée ici avec sa source et
sa licence :

| Fichier | Source | Auteur | Licence | Date de relevé |
| --- | --- | --- | --- | --- |
| — | — | — | — | — |
