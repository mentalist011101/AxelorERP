// Recherche des photos et vidéos présentes dans public/ au moment du build.
// Le site ne demande jamais un fichier absent : il ne connaît que ce qui est listé ici.
//
// Fichiers attendus (produits par « npm run photos », voir docs/photos-produits.md) :
//   produits/<code>.webp      + produits/<code>-400w.webp, produits/<code>-800w.webp
//   familles/<CODE>.webp      + familles/<CODE>-400w.webp
//   accueil/accueil.webp      + accueil/accueil-480w.webp, accueil/accueil-800w.webp
//   accueil/accueil.mp4       (boucle d'en-tête facultative, moins de 1,5 Mo)
//   tiktok/<n>.webp           + tiktok/<n>-320w.webp, tiktok/<n>-480w.webp (vignettes déclarées dans boutique.json)
// Le suffixe « -<largeur>w » désigne une taille réduite de la même photo.

import fs from 'node:fs'
import path from 'node:path'
import type { ImageSource, Media, ResponsiveImage } from '../src/data/types'
import { cleanTikTokVideos } from './tiktok'
import { readWebpSize } from './webp-size'

/** Poids maximal de la boucle vidéo d'en-tête (RETOURS.md, 2026-12-10). */
export const MAX_HERO_VIDEO_BYTES = 1_500_000

const VARIANT_PATTERN = /^(.+)-(\d+)w$/

/** Nom de la photo sans le suffixe de taille : « VEL-001-400w » → « VEL-001 ». */
function baseNameOf(fileStem: string): string {
  const match = VARIANT_PATTERN.exec(fileStem)
  if (match === null) {
    return fileStem
  }
  return match[1] ?? fileStem
}

/** Regroupe les tailles d'une même photo et garde la plus grande comme image principale. */
function toResponsiveImage(sources: ImageSource[]): ResponsiveImage | null {
  const sorted = [...sources].sort((first, second) => first.width - second.width)
  const largest = sorted[sorted.length - 1]
  if (largest === undefined) {
    return null
  }
  return { path: largest.path, width: largest.width, height: largest.height, sources: sorted }
}

/** Photos WebP d'un dossier de public/, regroupées par nom (toutes tailles réunies). */
export function scanImageFolder(publicDir: string, folder: string): Map<string, ResponsiveImage> {
  const directory = path.join(publicDir, folder)
  const groups = new Map<string, ImageSource[]>()
  if (!fs.existsSync(directory)) {
    return new Map()
  }
  for (const fileName of fs.readdirSync(directory).sort()) {
    if (!fileName.toLowerCase().endsWith('.webp')) {
      continue
    }
    const size = readWebpSize(path.join(directory, fileName))
    if (size === null) {
      console.warn(`[dlec] Photo illisible ignorée : ${folder}/${fileName}`)
      continue
    }
    const stem = fileName.slice(0, -'.webp'.length)
    const baseName = baseNameOf(stem)
    const group = groups.get(baseName) ?? []
    group.push({ path: `${folder}/${fileName}`, width: size.width, height: size.height })
    groups.set(baseName, group)
  }
  const images = new Map<string, ResponsiveImage>()
  for (const [baseName, sources] of groups) {
    const image = toResponsiveImage(sources)
    if (image !== null) {
      images.set(baseName, image)
    }
  }
  return images
}

/** Boucle vidéo d'en-tête, seulement si elle existe, pèse moins de 1,5 Mo et a sa photo d'attente. */
function findHeroVideo(publicDir: string, hasHeroPhoto: boolean): string | null {
  const relativePath = 'accueil/accueil.mp4'
  const file = path.join(publicDir, relativePath)
  if (!fs.existsSync(file)) {
    return null
  }
  const sizeInBytes = fs.statSync(file).size
  if (sizeInBytes >= MAX_HERO_VIDEO_BYTES) {
    console.warn(`[dlec] Boucle vidéo ignorée : ${relativePath} pèse ${Math.round(sizeInBytes / 1000)} Ko (maximum 1 500 Ko).`)
    return null
  }
  if (!hasHeroPhoto) {
    console.warn('[dlec] Boucle vidéo ignorée : il faut aussi la photo d’accueil, qui sert d’image d’attente.')
    return null
  }
  return relativePath
}

/**
 * Vignette déclarée dans boutique.json (« tiktok/1.webp »), cherchée parmi les photos du
 * dossier ; null si elle n'existe pas.
 */
function findPublicImage(publicDir: string, relativePath: string): ResponsiveImage | null {
  const folder = path.posix.dirname(relativePath)
  const stem = path.posix.basename(relativePath, '.webp')
  const images = scanImageFolder(publicDir, folder)
  return images.get(stem) ?? null
}

function mapToRecord(images: Map<string, ResponsiveImage>): Record<string, ResponsiveImage> {
  const record: Record<string, ResponsiveImage> = {}
  for (const [name, image] of images) {
    record[name] = image
  }
  return record
}

/** Toutes les photos et vidéos du site, d'après les fichiers présents et boutique.json. */
export function loadMedia(publicDir: string, rawTikTokVideos: unknown): Media {
  const heroImages = scanImageFolder(publicDir, 'accueil')
  const hero = heroImages.get('accueil') ?? null
  return {
    products: mapToRecord(scanImageFolder(publicDir, 'produits')),
    families: mapToRecord(scanImageFolder(publicDir, 'familles')),
    illustrations: mapToRecord(scanImageFolder(publicDir, 'illustrations')),
    hero,
    heroVideo: findHeroVideo(publicDir, hero !== null),
    tiktok: cleanTikTokVideos(rawTikTokVideos, (relativePath) => findPublicImage(publicDir, relativePath)),
  }
}
