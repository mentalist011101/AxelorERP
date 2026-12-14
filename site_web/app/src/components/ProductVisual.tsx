import { familyName, productIllustration, productObjectType, productPhoto } from '../data/catalogue'
import type { Product } from '../data/types'
import type { ImageSizesKey } from '../lib/responsive-image'
import { extractMeasure } from '../lib/measure'
import { familyTone } from './illustrations/family-tone'
import { FamilyPattern } from './illustrations/FamilyPattern'
import { ObjectIllustration } from './illustrations/ObjectIllustration'
import { Photo, type PhotoLoad } from './Photo'

// Visuel d'un article, du plus précis au plus général :
// 1. sa photo, si public/produits/<code>.webp existait au build (srcset, width, height) ;
// 2. une photo d'illustration libre de droits de son type d'objet (public/illustrations/),
//    toujours marquée « Photo d'illustration » : elle montre le genre d'article, pas l'article
//    livré (décembre 2026, direction A) ;
// 3. le dessin de son type d'objet, reconnu dans le nom (data/object-types.ts) ;
// 4. sinon le motif de sa famille, dans les tons de sa tuile : aucun objet, aucun texte
//    (critique 2, M8 : jamais un objet qui pourrait être faux ; critique 3, m41).
// Le fond du visuel prend la teinte claire de la famille (RETOURS.md, 2026-12-10).

type Props = {
  product: Product
  /** « square » pour les cartes, « wide » (4:3) pour la fiche ; une photo reste toujours carrée. */
  shape?: 'square' | 'wide'
  /** Chargement de la photo : « priority » pour le visuel de la fiche (voir Photo.tsx). */
  load?: PhotoLoad
  /**
   * Photo décorative (alt="") : dans une carte ou une ligne du panier, le nom de l'article
   * est écrit juste à côté, un lecteur d'écran l'entendrait deux fois (critique 7, m74).
   */
  decorative?: boolean
  /** Largeur affichée de la photo (attribut sizes), selon la place du visuel. */
  sizes?: ImageSizesKey
  /** Agrandit le visuel au survol de la carte parente (classe « group »). */
  liftOnHover?: boolean
  /** Étiquette de mesure (masquée sur les petites vignettes du panier). */
  showMeasure?: boolean
  /** Sans arrondi : le visuel remplit le haut d'une carte arrondie (cartes de la boutique). */
  flush?: boolean
  className?: string
}

// Mouvements au survol, seulement si l'on n'a pas demandé moins d'animations (motion-safe).
// Tailwind 4 écrit le zoom dans la propriété CSS « scale » et le soulèvement dans
// « translate » : « transform-none » ne les annulait pas (critique 7, M13). Avec motion-safe,
// ces classes n'existent tout simplement pas quand « réduire les animations » est actif.
const LIFT_CLASSES =
  'transition-transform duration-200 ease-out motion-safe:group-hover:-translate-y-1 motion-safe:group-hover:scale-[1.03]'

/** Zoom de la photo au survol : elle grossit dans son cadre, qui la coupe (aucun saut de page). */
const PHOTO_ZOOM_CLASSES = 'transition-transform duration-300 ease-out motion-safe:group-hover:scale-[1.04]'

function Illustration({ product, className }: { product: Product; className: string }) {
  const objectType = productObjectType(product)
  if (objectType !== null) {
    return <ObjectIllustration type={objectType} className={className} />
  }
  return (
    <FamilyPattern
      familyCode={product.category}
      familyName={familyName(product.category)}
      seed={product.code}
      className={className}
    />
  )
}

export function ProductVisual({
  product,
  shape = 'square',
  load = 'lazy',
  decorative = false,
  sizes = 'card',
  liftOnHover = false,
  showMeasure = true,
  flush = false,
  className = '',
}: Props) {
  const ownPhoto = productPhoto(product)
  const illustrationPhoto = ownPhoto === null ? productIllustration(product) : null
  const photo = ownPhoto ?? illustrationPhoto
  const isIllustrative = illustrationPhoto !== null
  // Une photo est recadrée en carré par « npm run photos » : la fiche l'affiche carrée aussi,
  // pour ne jamais couper le haut ou le bas de l'article.
  const isSquare = shape === 'square' || photo !== null
  const ratio = isSquare ? 'aspect-square' : 'aspect-[4/3]'
  const tone = familyTone(product.category)

  // La mesure (« 200 L ») ne s'affiche que sur un visuel générique (dessin ou photo
  // d'illustration) du bon type d'objet, en haut à gauche : une vraie photo la montre déjà.
  const hasGenericVisual = ownPhoto === null && productObjectType(product) !== null
  const measure = showMeasure && hasGenericVisual ? extractMeasure(product.name) : null
  const photoAlt = isIllustrative ? `${product.name}, photo d'illustration` : product.name
  // Avec une étiquette, le dessin descend sous une bande libre de 28 px : elle ne touche
  // jamais l'objet (critique 2, m31). Le disque du fond déborde du dessin décalé
  // (overflow visible) : seul le cadre arrondi le coupe, jamais un bord droit (critique 4, m48).
  const illustrationBox =
    measure === null ? 'inset-0 size-full' : 'inset-x-0 top-7 bottom-0 h-[calc(100%-1.75rem)] w-full overflow-visible'

  return (
    <div className={`relative overflow-hidden ${flush ? '' : 'rounded-card'} ${tone.background} ${tone.disc} ${ratio} ${className}`}>
      {photo === null ? (
        <Illustration product={product} className={`absolute ${illustrationBox} ${liftOnHover ? LIFT_CLASSES : ''}`} />
      ) : (
        <Photo
          image={photo}
          alt={decorative ? '' : photoAlt}
          sizes={sizes}
          load={load}
          className={`absolute inset-0 size-full object-cover ${liftOnHover ? PHOTO_ZOOM_CLASSES : ''}`}
        />
      )}
      {measure === null ? null : (
        <span className="absolute top-2 left-2 rounded-full bg-surface px-2 py-0.5 text-xs font-semibold whitespace-nowrap text-ink shadow-raised sm:top-3 sm:left-3">
          {measure}
        </span>
      )}
      {/* Vignette du panier trop petite pour la puce : la fiche de l'article porte la mention. */}
      {isIllustrative && sizes !== 'thumbnail' ? (
        <span className="absolute top-2 right-2 rounded-full bg-ink/75 px-2 py-0.5 text-[0.6875rem] leading-4 font-semibold whitespace-nowrap text-white sm:top-3 sm:right-3">
          Photo d'illustration
        </span>
      ) : null}
    </div>
  )
}
