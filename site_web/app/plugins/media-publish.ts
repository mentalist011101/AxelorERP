// Photos réellement publiées (critique 7, m71).
// Vite copie tout public/ dans dist/. Une photo dont le code n'existe pas dans le catalogue
// (faute de frappe, article retiré : « XYZ-999.webp ») serait donc publiée, et listée dans
// le paquet JS, sans jamais servir. Ce module :
// 1. ne garde dans les médias du site que les photos d'articles et de familles du catalogue,
//    avec un avertissement [dlec] pour chaque photo écartée ;
// 2. après le build, retire de dist/ tout fichier des dossiers de photos que le site ne
//    référence pas (photo écartée, vignette TikTok non déclarée, fichier parasite).

import fs from 'node:fs'
import path from 'node:path'
import { resolveFamilyKey } from '../src/data/family-key'
import type { Catalogue, Media, ResponsiveImage } from '../src/data/types'

/** Dossiers de public/ remplis par « npm run photos » (jamais commités). */
const MEDIA_FOLDERS = ['produits', 'familles', 'accueil', 'tiktok']

/** Codes de famille acceptés : ceux du catalogue, et la famille reconnue de chacun (VEL, GEM…). */
function familyCodes(catalogue: Catalogue): Set<string> {
  const codes = new Set<string>()
  for (const category of catalogue.categories) {
    codes.add(category.code)
    const familyKey = resolveFamilyKey(category.code, category.name)
    if (familyKey !== null) {
      codes.add(familyKey)
    }
  }
  return codes
}

/** Photos dont le nom est un code connu ; avertit pour chacune des autres (« aucun article »). */
function keepKnown(
  images: Record<string, ResponsiveImage>,
  knownCodes: Set<string>,
  folder: string,
  missingText: string,
): Record<string, ResponsiveImage> {
  const kept: Record<string, ResponsiveImage> = {}
  for (const [code, image] of Object.entries(images)) {
    if (knownCodes.has(code)) {
      kept[code] = image
      continue
    }
    console.warn(`[dlec] Photo non publiée : ${folder}/${code}.webp (${missingText} « ${code} » dans le catalogue).`)
  }
  return kept
}

/** Médias du site, sans les photos d'articles ni de familles absents du catalogue. */
export function keepCatalogueMedia(media: Media, catalogue: Catalogue): Media {
  const productCodes = new Set<string>()
  for (const product of catalogue.products) {
    productCodes.add(product.code)
  }
  return {
    ...media,
    products: keepKnown(media.products, productCodes, 'produits', 'aucun article'),
    families: keepKnown(media.families, familyCodes(catalogue), 'familles', 'aucune famille'),
  }
}

/** Chemins (relatifs à public/) de tous les fichiers que le site référence. */
function referencedPaths(media: Media): Set<string> {
  const images: ResponsiveImage[] = [...Object.values(media.products), ...Object.values(media.families)]
  if (media.hero !== null) {
    images.push(media.hero)
  }
  for (const video of media.tiktok) {
    images.push(video.thumbnail)
  }
  const paths = new Set<string>()
  for (const image of images) {
    for (const source of image.sources) {
      paths.add(source.path)
    }
  }
  if (media.heroVideo !== null) {
    paths.add(media.heroVideo)
  }
  return paths
}

/** Retire de dist/ les fichiers des dossiers de photos que le site ne référence pas. */
export function pruneUnusedMedia(outDir: string, media: Media): void {
  const keep = referencedPaths(media)
  let removedCount = 0
  for (const folder of MEDIA_FOLDERS) {
    const directory = path.join(outDir, folder)
    if (!fs.existsSync(directory)) {
      continue
    }
    for (const fileName of fs.readdirSync(directory)) {
      const relativePath = `${folder}/${fileName}`
      if (keep.has(relativePath)) {
        continue
      }
      fs.rmSync(path.join(directory, fileName), { recursive: true, force: true })
      removedCount += 1
    }
    // Un dossier vidé (aucune photo retenue) disparaît aussi.
    if (fs.readdirSync(directory).length === 0) {
      fs.rmdirSync(directory)
    }
  }
  if (removedCount > 0) {
    console.info(`[dlec] ${removedCount} fichier(s) de photos non référencé(s) retiré(s) de dist/.`)
  }
}
