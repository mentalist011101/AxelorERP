import type { Product } from '../data/types'
import { formatPrice } from '../lib/format'

// Prix d'un article, ou « Prix sur demande » quand le catalogue n'en donne pas.
// En forme d'étiquette jaune (asTag) sur les cartes et la fiche : c'est la signature du site.

type Props = {
  product: Product
  className?: string
  /** Affiche le prix dans une étiquette jaune découpée (utilitaire price-tag). */
  asTag?: boolean
}

export function Price({ product, className = '', asTag = false }: Props) {
  const text = product.price > 0 ? formatPrice(product.price) : 'Prix sur demande'
  const tag = asTag ? 'price-tag' : ''
  return <p className={`whitespace-nowrap tabular-nums ${tag} ${className}`}>{text}</p>
}
