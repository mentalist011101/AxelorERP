import { familyName, productPhotoUrl } from '../data/catalogue'
import { detectObjectType } from '../data/object-types'
import type { Product } from '../data/types'
import { extractMeasure } from '../lib/measure'
import { NeutralVisual } from './illustrations/NeutralVisual'
import { ObjectIllustration } from './illustrations/ObjectIllustration'

// Visuel d'un article, du plus précis au plus général :
// 1. sa photo, si public/produits/<code>.webp existe ;
// 2. le dessin de son type d'objet, reconnu dans le nom (data/object-types.ts) ;
// 3. sinon un visuel neutre : couleur et nom de sa famille, motif abstrait, aucun objet
//    (critique 2, M8 : jamais un objet qui pourrait être faux).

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

const LIFT_CLASSES =
  'transition-transform duration-200 ease-out group-hover:-translate-y-1 group-hover:scale-[1.03] motion-reduce:transform-none'

function Illustration({ product, className }: { product: Product; className: string }) {
  const objectType = detectObjectType(product.name)
  if (objectType !== null) {
    return <ObjectIllustration type={objectType} className={className} />
  }
  return (
    <NeutralVisual
      familyCode={product.category}
      familyName={familyName(product.category)}
      className={className}
    />
  )
}

export function ProductVisual({ product, shape = 'square', eager = false, liftOnHover = false, showMeasure = true, className = '' }: Props) {
  const photoUrl = productPhotoUrl(product)
  const ratio = shape === 'square' ? 'aspect-square' : 'aspect-[4/3]'
  const lift = liftOnHover ? LIFT_CLASSES : ''

  // La mesure (« 200 L ») ne s'affiche que sur le dessin du bon type d'objet, en haut à gauche.
  const hasObjectDrawing = photoUrl === null && detectObjectType(product.name) !== null
  const measure = showMeasure && hasObjectDrawing ? extractMeasure(product.name) : null
  // Avec une étiquette, le dessin descend sous une bande libre de 28 px : elle ne touche
  // jamais l'objet (critique 2, m31).
  const illustrationBox = measure === null ? 'inset-0 size-full' : 'inset-x-0 top-7 bottom-0 h-[calc(100%-1.75rem)] w-full'

  return (
    <div className={`relative overflow-hidden rounded-card bg-surface-muted ${ratio} ${className}`}>
      {photoUrl === null ? (
        <Illustration product={product} className={`absolute ${illustrationBox} ${lift}`} />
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
      {measure === null ? null : (
        <span className="absolute top-2 left-2 rounded-full bg-surface px-2 py-0.5 text-xs font-semibold whitespace-nowrap text-ink shadow-raised sm:top-3 sm:left-3">
          {measure}
        </span>
      )}
    </div>
  )
}
