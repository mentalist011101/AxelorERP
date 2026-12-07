import type { Product } from '../../data/types'
import { CheckIcon } from '../icons'

// Confirmation d'ajout, persistante tant que le tiroir est ouvert (pas de message fugace).

export function AddedNotice({ product }: { product: Product }) {
  return (
    <p
      role="status"
      className="mb-4 flex items-start gap-2 rounded-field bg-success px-3 py-2.5 text-sm font-semibold text-white"
    >
      <CheckIcon className="mt-px size-4 shrink-0" />
      <span>« {product.name} » a été ajouté à votre panier.</span>
    </p>
  )
}
