import type { ReactNode } from 'react'
import { shop } from '../../data/catalogue'
import type { Product } from '../../data/types'
import { deliveryPromise } from '../../lib/delivery'
import { SparkIcon, TruckIcon, WalletIcon } from '../icons'

// Réassurance compacte de la fiche : paiement, livraison, article neuf.
// Quand le délai de livraison est renseigné (boutique.json), la ligne de livraison le donne.

function Line({ icon, children }: { icon: ReactNode; children: ReactNode }) {
  return (
    <li className="flex items-start gap-3">
      <span className="mt-0.5 text-ink-muted">{icon}</span>
      <span>{children}</span>
    </li>
  )
}

/** Ligne de livraison : délai s'il est connu pour cet article, sinon « confirmés sur WhatsApp ». */
function deliveryLine(product: Product): string {
  const promise = deliveryPromise(product)
  if (promise !== null) {
    return `${promise} ; frais confirmés sur WhatsApp`
  }
  if (shop.city === '') {
    return 'Livraison : frais et délai confirmés sur WhatsApp'
  }
  return `Livraison à ${shop.city} : frais et délai confirmés sur WhatsApp`
}

export function ProductReassurance({ product }: { product: Product }) {
  const delivery = deliveryLine(product)
  return (
    <ul className="mt-6 space-y-3 text-sm">
      <Line icon={<WalletIcon />}>Paiement à la livraison ou par Mobile Money</Line>
      <Line icon={<TruckIcon />}>{delivery}</Line>
      <Line icon={<SparkIcon />}>Article neuf</Line>
    </ul>
  )
}
