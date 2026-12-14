import { m } from 'motion/react'
import { useState } from 'react'
import { useCart } from '../../cart/cart-context'
import { formatCount, formatPrice } from '../../lib/format'
import { BADGE_SPRING } from '../../lib/motion'
import { BagIcon } from '../icons'

// Bouton panier de l'en-tête : badge de quantité (rebond à chaque ajout) et
// sous-total à côté dès 1024 px.

function cartLabel(itemCount: number, total: number): string {
  if (itemCount === 0) {
    return 'Ouvrir le panier, vide'
  }
  return `Ouvrir le panier, ${formatCount(itemCount, 'article', 'articles')}, ${formatPrice(total)}`
}

export function CartButton() {
  const { itemCount, total, openCart } = useCart()
  // Pas de rebond au chargement de la page : seulement quand la quantité change.
  const [countAtLoad] = useState(itemCount)
  const shouldBump = itemCount !== countAtLoad

  return (
    <button
      type="button"
      onClick={openCart}
      aria-label={cartLabel(itemCount, total)}
      className="relative ml-1 inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-full bg-ink px-3 text-white transition-colors hover:bg-accent-strong sm:px-4"
    >
      <BagIcon className="size-5" />
      <span className="hidden text-sm font-bold sm:inline">Panier</span>
      {itemCount > 0 ? (
        <span className="hidden text-sm font-semibold tabular-nums lg:inline">{formatPrice(total)}</span>
      ) : null}
      {itemCount > 0 ? (
        <m.span
          key={itemCount}
          aria-hidden="true"
          className="absolute -top-1 -right-1 grid h-5 min-w-5 place-items-center rounded-full bg-accent px-1 text-xs font-extrabold text-white tabular-nums ring-2 ring-white"
          initial={shouldBump ? { scale: 1.18 } : false}
          animate={{ scale: 1 }}
          transition={BADGE_SPRING}
        >
          {itemCount}
        </m.span>
      ) : null}
    </button>
  )
}
