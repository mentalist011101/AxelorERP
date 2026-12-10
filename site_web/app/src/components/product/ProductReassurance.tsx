import type { ReactNode } from 'react'
import { shop } from '../../data/catalogue'
import { SparkIcon, TruckIcon, WalletIcon } from '../icons'

// Réassurance compacte de la fiche : paiement, livraison, article neuf.

function Line({ icon, children }: { icon: ReactNode; children: ReactNode }) {
  return (
    <li className="flex items-start gap-3">
      <span className="mt-0.5 text-ink-muted">{icon}</span>
      <span>{children}</span>
    </li>
  )
}

export function ProductReassurance() {
  const delivery =
    shop.city === ''
      ? 'Livraison : frais et délai confirmés sur WhatsApp'
      : `Livraison à ${shop.city} : frais et délai confirmés sur WhatsApp`
  return (
    <ul className="mt-6 space-y-3 text-sm">
      <Line icon={<WalletIcon />}>Paiement à la livraison ou par Mobile Money</Line>
      <Line icon={<TruckIcon />}>{delivery}</Line>
      <Line icon={<SparkIcon />}>Article neuf</Line>
    </ul>
  )
}
