import type { ResponsiveImage } from '../data/types'

// Adresses et attributs srcset / sizes des photos. Partagé entre le site (navigateur) et le
// plugin de build, qui s'en sert pour précharger la photo d'en-tête : les deux doivent
// produire exactement le même srcset et le même sizes, sinon le navigateur télécharge
// la photo deux fois.

/**
 * Largeur affichée de chaque photo, selon l'écran (attribut sizes). Elle suit la grille des
 * pages (marges 16 / 24 / 32 px, largeur maximale 1280 px) ; une valeur un peu large ne
 * coûte rien, une valeur trop petite rendrait la photo floue.
 */
export const IMAGE_SIZES = {
  /** Carte d'article : 2 colonnes, 3 dès 768 px, 4 dès 1024 px. */
  card: '(min-width: 80rem) 290px, (min-width: 64rem) 23vw, (min-width: 48rem) 31vw, 47vw',
  /** Carte de la rangée « Notre sélection » (un peu plus large qu'une colonne sur mobile, 4,25 par rangée dès 1024 px). */
  rail: '(min-width: 80rem) 275px, (min-width: 64rem) 22vw, (min-width: 48rem) 31vw, 45vw',
  /** Visuel principal de la fiche : colonne de gauche dès 768 px. */
  product: '(min-width: 80rem) 660px, (min-width: 48rem) 50vw, 100vw',
  /** Vignette du panier. */
  thumbnail: '64px',
  /** Tuile de famille : une par ligne sur mobile (44 % de la tuile), 2 puis 3 colonnes. */
  family: '(min-width: 80rem) 350px, (min-width: 48rem) 30vw, (min-width: 40rem) 45vw, 44vw',
  /** Photo d'en-tête : colonne de droite dès 1024 px, pleine largeur avant. */
  hero: '(min-width: 80rem) 620px, (min-width: 64rem) 52vw, 100vw',
  /**
   * Vignette TikTok (TikTokSection.tsx) : une colonne de la grille dès 1024 px (222 à 286 px),
   * environ 31 % à 768 px, 40 % à 640 px, 62 % de la rangée sur mobile (222 px à 390 px).
   * À 390 px, densité 2 : 452 px demandés, la variante 480w suffit (critique 7, M12).
   */
  tiktok: '(min-width: 80rem) 290px, (min-width: 64rem) 23vw, (min-width: 48rem) 31vw, (min-width: 40rem) 40vw, 58vw',
} as const

export type ImageSizesKey = keyof typeof IMAGE_SIZES

/** Adresse d'un fichier de public/, depuis la base du site ; chaque segment est encodé. */
export function publicUrl(base: string, path: string): string {
  const segments = path.split('/')
  const encodedSegments: string[] = []
  for (const segment of segments) {
    encodedSegments.push(encodeURIComponent(segment))
  }
  return base + encodedSegments.join('/')
}

/** Valeur de srcset : « /produits/VEL-001-400w.webp 400w, /produits/VEL-001.webp 1200w ». */
export function buildSrcSet(base: string, image: ResponsiveImage): string {
  const candidates: string[] = []
  for (const source of image.sources) {
    const url = publicUrl(base, source.path)
    candidates.push(`${url} ${source.width}w`)
  }
  return candidates.join(', ')
}
