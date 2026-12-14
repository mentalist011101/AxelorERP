import type { Product } from '../data/types'
import { formatPrice } from '../lib/format'

// Prix d'un article, ou « Prix sur demande » quand le catalogue n'en donne pas.
// Mis en avant (asTag) sur la fiche : chiffres dans la police d'enseigne, sans étiquette.

type Props = {
  product: Product
  className?: string
  /** Affiche le prix en grand, dans la police d'enseigne (utilitaire price-tag). */
  asTag?: boolean
}

export function Price({ product, className = '', asTag = false }: Props) {
  const text = product.price > 0 ? formatPrice(product.price) : 'Prix sur demande'
  const tag = asTag ? 'price-tag' : ''
  return <p className={`whitespace-nowrap tabular-nums ${tag} ${className}`}>{text}</p>
}
