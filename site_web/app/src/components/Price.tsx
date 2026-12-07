import type { Product } from '../data/types'
import { formatPrice } from '../lib/format'

// Prix d'un article, ou « Prix sur demande » quand le catalogue n'en donne pas.

type Props = {
  product: Product
  className?: string
}

export function Price({ product, className = '' }: Props) {
  const text = product.price > 0 ? formatPrice(product.price) : 'Prix sur demande'
  return <p className={`whitespace-nowrap tabular-nums ${className}`}>{text}</p>
}
