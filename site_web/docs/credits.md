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
| Dessins d'objets (vélo, chaîne, pneu, réfrigérateur, cuisinière, machine à laver, ventilateur, téléviseur, enceinte, marmite, assiettes, chaise, table, plante, poussette, biberon, colis), `site_web/app/src/components/illustrations/objects.tsx` | Créations originales pour ce site | Propriété du projet |
| Compositions des familles et scène du héros (`illustrations/FamilyIllustration.tsx`, `home/HeroScene.tsx`), assemblées à partir des dessins ci-dessus | Créations originales pour ce site | Propriété du projet |
| Pictogrammes d'interface (panier, recherche, bulle de discussion, camion, portefeuille…), `site_web/app/src/components/icons.tsx` | Créations originales pour ce site | Propriété du projet |
| Favicon `site_web/app/public/favicon.svg` et image d'aperçu `site_web/app/public/og-image.png` | Créations originales pour ce site (l'image d'aperçu assemble les illustrations ci-dessus) | Propriété du projet |

La bulle de discussion du bouton de commande est un dessin générique : ce n'est **pas** le logo
de WhatsApp. Le site n'utilise aucun logo de marque (WhatsApp, TikTok, Facebook ou marques
d'articles) : les réseaux sont cités en toutes lettres.

## Photos

Aucune photo. Au tour 2 (critique 1, M2), le choix entre des photos libres de droits et une
composition illustrée pour le héros et les familles s'est porté sur la composition illustrée :

- une photo d'Unsplash ou de Pexels montrerait un intérieur et des appareils que DLEC ne vend
  pas forcément, souvent avec une marque visible : c'est le même défaut de confiance que les
  illustrations trompeuses relevées en M1 ;
- la scène en SVG pèse quelques kilo-octets, sans requête réseau : l'accueil reste rapide sur
  un réseau mobile lent, et rien ne retarde le premier affichage ;
- elle reste cohérente avec les dessins des articles (même trait, même accent) et n'appelle aucun
  crédit ni aucune vérification de licence.

Les photos d'articles iront dans `site_web/app/public/produits/` (mode d'emploi :
`site_web/docs/photos-produits.md`). Toute photo ajoutée doit être listée ici avec sa source et
sa licence :

| Fichier | Source | Auteur | Licence |
| --- | --- | --- | --- |
| — | — | — | — |
