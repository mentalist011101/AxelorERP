# Crédits et licences — site vitrine DLEC

Ce fichier recense tout ce qui, dans le site, n'a pas été écrit pour lui. À tenir à jour à chaque
ajout de police, d'image ou de photo.

## Police

| Élément | Source | Licence | Fichier dans le dépôt |
| --- | --- | --- | --- |
| **Archivo** (police unique du site), © 2020 The Archivo Project Authors | Projet d'origine : https://github.com/Omnibus-Type/Archivo (aussi distribuée par Google Fonts) | **SIL Open Font License 1.1** (texte complet dans `site_web/app/public/fonts/OFL.txt`) | `site_web/app/public/fonts/archivo-latin.woff2` |

- Fichier auto-hébergé (aucune requête vers Google au chargement du site) : sous-ensemble
  « latin » (couvre le français, guillemets et espaces insécables compris), axes variables
  réduits à la graisse 400 à 900 et à la chasse 88 à 125 %. Poids : 72 Ko, préchargé.
- Archivo remplace Bricolage Grotesque depuis la refonte de décembre 2026 (direction
  « Étiquette ») : elle sert aux titres comme au texte courant.

## Illustrations et pictogrammes

| Élément | Auteur | Licence |
| --- | --- | --- |
| Dessins d'objets (vélo, chaîne, pneu, réfrigérateur, congélateur, cuisinière, machine à laver, climatiseur, ventilateur, fer à repasser, téléviseur, enceinte, marmite, assiettes, verres, chaise, table, lit, matelas, plante, poussette, biberon, colis), `site_web/app/src/components/illustrations/objects.tsx` | Créations originales pour ce site | Propriété du projet |
| Compositions des familles (`illustrations/FamilyIllustration.tsx`), motifs géométriques des familles pour les articles sans dessin précis (`illustrations/FamilyPattern.tsx`) | Créations originales pour ce site | Propriété du projet |
| Pictogrammes d'interface (panier, recherche, bulle de discussion, camion, portefeuille…), `site_web/app/src/components/icons.tsx` | Créations originales pour ce site | Propriété du projet |
| Favicon `site_web/app/public/favicon.svg` et image d'aperçu `site_web/app/public/og-image.png` | Créations originales pour ce site (l'image d'aperçu assemble les illustrations ci-dessus) | Propriété du projet |

La bulle de discussion du bouton de commande est un dessin générique : ce n'est **pas** le logo
de WhatsApp. Le site n'utilise aucun logo de marque (WhatsApp, TikTok, Facebook ou marques
d'articles) : les réseaux sont cités en toutes lettres.

## Photos

### Photos d'illustration (refonte de décembre 2026)

Neuf photos libres de droits illustrent les types d'articles tant que DLEC n'a pas fourni ses
propres photos. Elles montrent **le genre d'article, pas l'article vendu** : le site les marque
toujours « Photo d'illustration » (sur le visuel, et par une phrase sur la fiche article), et
une vraie photo de l'article, dès qu'elle existe dans `public/produits/`, passe devant.
Elles ont été choisies sans marque ni logo visible, recadrées en carré et converties en WebP
(800, 600 et 400 px de large selon la taille d'origine, 60 Ko au plus chacune) dans
`site_web/app/public/illustrations/<type>.webp`, où `<type>` est le type d'objet reconnu dans
le nom de l'article (`src/data/object-types.ts`).

Licence : **Unsplash License** (https://unsplash.com/license), relue sur la page de chaque
photo le 14/12/2026 (« Free to use under the Unsplash License ») : usage commercial permis,
sans autorisation ni mention obligatoire ; la mention ci-dessous est faite par courtoisie.
Elle interdit de revendre la photo telle quelle ou de l'intégrer à un service concurrent
d'Unsplash, ce que le site ne fait pas.

| Fichier | Photographe | Page de la photo |
| --- | --- | --- |
| `assiettes.webp` (image de synthèse) | Jesse Kojo Kuntoh | https://unsplash.com/photos/stack-of-white-ceramic-plates-ZBfrmXJ5hwk |
| `chaise.webp` | Declan Sun | https://unsplash.com/photos/a-blue-chair-with-a-woven-seat-pad-TSrlAWs0q_Y |
| `cuisiniere.webp` | Erik Mclean | https://unsplash.com/photos/white-and-black-gas-range-oven-aPoF91L-n6k |
| `enceinte.webp` | Nicolas J Leclercq | https://unsplash.com/photos/white-and-silver-portable-speaker-on-brown-wooden-table-gbG65gRAGx4 |
| `marmite.webp` | matsushita kouki | https://unsplash.com/photos/a-shiny-metal-pot-with-a-handle-sits-on-wood-cQzcaPBydOg |
| `poussette.webp` | Kyaw Zay Ya | https://unsplash.com/photos/red-and-black-stroller-VwcQugHISd0 |
| `refrigerateur.webp` | Lisa Anna | https://unsplash.com/photos/a-refrigerator-in-a-kitchen-next-to-a-window-ZkWMfHPNWpw |
| `televiseur.webp` | Howard Bouchevereau | https://unsplash.com/photos/black-flat-screen-tv-turned-on-near-white-wooden-table-Wx23XPAlseI |
| `velo.webp` | Rama Januartino | https://unsplash.com/photos/road-bike-in-studio-with-light-e3uShNVc73k |

Aucune photo sans marque n'a été trouvée pour la chaîne de vélo : elle garde son dessin. Pour
ajouter un type, déposer `<type>.webp` (et ses tailles `-600w`, `-400w`) dans
`public/illustrations/` et compléter ce tableau.

### Photos de DLEC

**Retours du 10/12.** Les photos viendront de DLEC (page Facebook de la boutique, photos prises en
boutique). Le binôme les prépare avec `npm run photos` (mode d'emploi :
`site_web/docs/photos-produits.md`), mais elles restent hors du dépôt (`.gitignore`) tant que
DLEC n'a pas confirmé par écrit leur usage sur le site. À l'accord, noter ici : source (« photos
DLEC COMPANY SARL, page Facebook »), date de l'accord et personne qui l'a donné. Les photos de
test des tours de développement étaient synthétiques (dégradés et texte « TEST » générés par
sharp), jamais commitées.

Les photos d'articles iront dans `site_web/app/public/produits/` (mode d'emploi :
`site_web/docs/photos-produits.md`). Toute photo ajoutée doit être listée ici avec sa source et
sa licence :

| Fichier | Source | Auteur | Licence | Date de relevé |
| --- | --- | --- | --- | --- |
| — | — | — | — | — |
