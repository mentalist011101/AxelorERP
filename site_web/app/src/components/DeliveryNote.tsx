import type { Product } from '../data/types'
import { deliveryPromise } from '../lib/delivery'
import { TruckIcon } from './icons'

// Mention de livraison d'un article (carte, fiche), seulement si le délai est renseigné.

type Props = {
  product: Product
  className?: string
}

export function DeliveryNote({ product, className = '' }: Props) {
  const text = deliveryPromise(product)
  if (text === null) {
    return null
  }
  return (
    <p className={`flex items-start gap-1.5 text-xs text-ink-muted sm:text-sm ${className}`}>
      <TruckIcon className="mt-px size-4 shrink-0" />
      <span>{text}</span>
    </p>
  )
}
