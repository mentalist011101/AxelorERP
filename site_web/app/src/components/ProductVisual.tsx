import { productPhotoUrl } from '../data/catalogue'
import type { Product } from '../data/types'
import { extractMeasure } from '../lib/measure'
import { FamilyIllustration } from './illustrations/FamilyIllustration'

// Visuel d'un article : sa photo si public/produits/<code>.webp existe,
// sinon l'illustration de sa famille, avec la mesure lue dans le nom.

type Props = {
  product: Product
  /** « square » pour les cartes, « wide » (4:3) pour la fiche. */
  shape?: 'square' | 'wide'
  /** Photo chargée tout de suite (visuel principal de la fiche). */
  eager?: boolean
  /** Agrandit l'illustration au survol de la carte parente (classe « group »). */
  liftOnHover?: boolean
  /** Étiquette de mesure (masquée sur les petites vignettes du panier). */
  showMeasure?: boolean
  className?: string
}

export function ProductVisual({ product, shape = 'square', eager = false, liftOnHover = false, showMeasure = true, className = '' }: Props) {
  const photoUrl = productPhotoUrl(product)
  const measure = extractMeasure(product.name)
  const ratio = shape === 'square' ? 'aspect-square' : 'aspect-[4/3]'
  const lift = liftOnHover
    ? 'transition-transform duration-200 ease-out group-hover:-translate-y-1 group-hover:scale-[1.03] motion-reduce:transform-none'
    : ''

  return (
    <div className={`relative overflow-hidden rounded-card bg-surface-muted ${ratio} ${className}`}>
      {photoUrl === null ? (
        <FamilyIllustration familyCode={product.category} className={`absolute inset-0 size-full ${lift}`} />
      ) : (
        <img
          src={photoUrl}
          alt={product.name}
          width={800}
          height={800}
          loading={eager ? 'eager' : 'lazy'}
          decoding="async"
          className={`absolute inset-0 size-full object-cover ${lift}`}
        />
      )}
      {showMeasure && measure !== null && photoUrl === null ? (
        <span className="absolute bottom-2 left-2 rounded-full bg-surface px-2 py-0.5 text-xs font-semibold text-ink">
          {measure}
        </span>
      ) : null}
    </div>
  )
}
