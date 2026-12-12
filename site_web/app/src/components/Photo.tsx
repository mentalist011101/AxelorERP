import type { ResponsiveImage } from '../data/types'
import { buildSrcSet, IMAGE_SIZES, publicUrl, type ImageSizesKey } from '../lib/responsive-image'

// Photo du site (article, famille, accueil, vignette TikTok), toujours :
// - en WebP, avec toutes ses tailles dans srcset et la largeur affichée dans sizes ;
// - avec width et height réels (lus au build) : la place est réservée, rien ne saute ;
// - chargée à la demande (lazy) sauf si elle est visible dès l'ouverture (priority).

type Props = {
  image: ResponsiveImage
  /** Texte alternatif ; '' pour une photo décorative (le nom est déjà écrit à côté). */
  alt: string
  /** Largeur affichée, d'après la place de la photo dans la page (lib/responsive-image.ts). */
  sizes: ImageSizesKey
  /** Photo visible dès l'ouverture (en-tête, visuel de la fiche) : chargée tout de suite. */
  priority?: boolean
  className?: string
}

export function Photo({ image, alt, sizes, priority = false, className = '' }: Props) {
  const base = import.meta.env.BASE_URL
  return (
    <img
      src={publicUrl(base, image.path)}
      srcSet={buildSrcSet(base, image)}
      sizes={IMAGE_SIZES[sizes]}
      width={image.width}
      height={image.height}
      alt={alt}
      loading={priority ? 'eager' : 'lazy'}
      fetchPriority={priority ? 'high' : 'auto'}
      decoding={priority ? 'auto' : 'async'}
      className={className}
    />
  )
}
