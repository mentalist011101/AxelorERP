import type { MouseEvent } from 'react'
import { Link } from 'react-router'
import { useCart, type CartItem } from '../../cart/cart-context'
import { displayName, formatPrice } from '../../lib/format'
import { ClockIcon, TrashIcon } from '../icons'
import { ProductVisual } from '../ProductVisual'
import { QuantityStepper } from '../QuantityStepper'

// Une ligne du panier, compacte pour les petits écrans :
// nom et bouton « Retirer » (icône), référence et prix unitaire, puis quantité et sous-total.

type Props = {
  item: CartItem
  /** Élément qui reçoit le focus quand la dernière ligne est retirée (titre du tiroir). */
  fallbackFocusId: string
}

/** Après un retrait, le focus va au bouton « Retirer » de la ligne voisine, sinon au titre. */
function findNextFocus(removedLine: Element | null, fallbackFocusId: string): HTMLElement | null {
  const neighbour = removedLine?.nextElementSibling ?? removedLine?.previousElementSibling ?? null
  const neighbourButton = neighbour?.querySelector<HTMLElement>('[data-remove-button]') ?? null
  if (neighbourButton !== null) {
    return neighbourButton
  }
  return document.getElementById(fallbackFocusId)
}

export function CartLine({ item, fallbackFocusId }: Props) {
  const { setQuantity, removeItem, closeCart } = useCart()
  const { product } = item
  const name = displayName(product.name)

  function handleRemove(event: MouseEvent<HTMLButtonElement>) {
    const line = event.currentTarget.closest('li')
    const nextFocus = findNextFocus(line, fallbackFocusId)
    removeItem(product.code)
    // La ligne disparaît au rendu suivant : on déplace le focus juste après.
    window.requestAnimationFrame(() => nextFocus?.focus())
  }

  return (
    <li className="flex gap-3 py-3">
      <ProductVisual product={product} sizes="thumbnail" decorative showMeasure={false} className="w-16 shrink-0 self-start rounded-field [--line-art-width:1.75px]" />
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex items-start justify-between gap-2">
          <Link
            to={`/article/${product.slug}`}
            onClick={closeCart}
            className="-mt-2.5 inline-flex min-h-11 items-center leading-snug font-semibold hover:underline"
          >
            {name}
          </Link>
          <button
            type="button"
            data-remove-button
            onClick={handleRemove}
            className="-mt-2 -mr-2 grid size-11 shrink-0 place-items-center rounded-full text-ink-muted hover:bg-surface-muted hover:text-ink"
            aria-label={`Retirer ${product.name} du panier`}
          >
            <TrashIcon className="size-5" />
          </button>
        </div>
        <p className="text-sm text-ink-muted">
          Réf. {product.code} · {formatPrice(product.price)} l’unité
        </p>
        {product.availability === 'sur_commande' ? (
          <p className="mt-1 inline-flex items-center gap-1 self-start rounded-full bg-surface-muted px-2 py-0.5 text-xs font-semibold text-ink-muted">
            <ClockIcon className="size-3.5" />
            Sur commande
          </p>
        ) : null}
        <div className="mt-2 flex items-center justify-between gap-2">
          <QuantityStepper
            size="sm"
            value={item.quantity}
            onChange={(quantity) => setQuantity(product.code, quantity)}
            productName={product.name}
          />
          <p className="font-semibold whitespace-nowrap tabular-nums">{formatPrice(item.lineTotal)}</p>
        </div>
      </div>
    </li>
  )
}
