import type { Ref } from 'react'
import type { ResponsiveImage } from '../data/types'
import { buildSrcSet, IMAGE_SIZES, publicUrl, type ImageSizesKey } from '../lib/responsive-image'

// Photo du site (article, famille, accueil, vignette TikTok), toujours :
// - en WebP, avec toutes ses tailles dans srcset et la largeur affichée dans sizes ;
// - avec width et height réels (lus au build) : la place est réservée, rien ne saute ;
// - chargée à la demande (lazy) sauf si elle est visible dès l'ouverture.

/**
 * Chargement de la photo :
 * - « lazy » : à la demande, sous la ligne de flottaison (par défaut) ;
 * - « eager » : tout de suite, priorité normale (première rangée du catalogue) ;
 * - « priority » : tout de suite et en priorité haute, pour l'élément le plus grand de
 *   l'écran (en-tête de l'accueil, visuel de la fiche, première carte du catalogue).
 */
export type PhotoLoad = 'lazy' | 'eager' | 'priority'

type Props = {
  image: ResponsiveImage
  /** Texte alternatif ; '' pour une photo décorative (le nom est déjà écrit à côté). */
  alt: string
  /** Largeur affichée, d'après la place de la photo dans la page (lib/responsive-image.ts). */
  sizes: ImageSizesKey
  load?: PhotoLoad
  className?: string
  /** Accès à l'<img> (l'en-tête y lit la taille choisie par srcset pour l'image d'attente de la vidéo). */
  imageRef?: Ref<HTMLImageElement>
}

export function Photo({ image, alt, sizes, load = 'lazy', className = '', imageRef }: Props) {
  const base = import.meta.env.BASE_URL
  const isLazy = load === 'lazy'
  return (
    <img
      ref={imageRef}
      src={publicUrl(base, image.path)}
      srcSet={buildSrcSet(base, image)}
      sizes={IMAGE_SIZES[sizes]}
      width={image.width}
      height={image.height}
      alt={alt}
      loading={isLazy ? 'lazy' : 'eager'}
      fetchPriority={load === 'priority' ? 'high' : 'auto'}
      decoding={isLazy ? 'async' : 'auto'}
      className={className}
    />
  )
}
