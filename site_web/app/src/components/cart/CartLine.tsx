import { Link } from 'react-router'
import { useCart, type CartItem } from '../../cart/cart-context'
import { formatPrice } from '../../lib/format'
import { TrashIcon } from '../icons'
import { ProductVisual } from '../ProductVisual'
import { QuantityStepper } from '../QuantityStepper'

// Une ligne du panier : visuel, nom, référence, prix unitaire, quantité, sous-total.

export function CartLine({ item }: { item: CartItem }) {
  const { setQuantity, removeItem, closeCart } = useCart()
  const { product } = item

  return (
    <li className="flex gap-3 py-4">
      <ProductVisual product={product} showMeasure={false} className="w-20 shrink-0 self-start rounded-field" />
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <Link
          to={`/article/${product.slug}`}
          onClick={closeCart}
          className="font-semibold leading-snug hover:underline"
        >
          {product.name}
        </Link>
        <p className="text-sm text-ink-muted">
          Réf. {product.code} · {formatPrice(product.price)} l’unité
        </p>
        <div className="mt-1 flex flex-wrap items-center justify-between gap-2">
          <QuantityStepper
            size="sm"
            value={item.quantity}
            onChange={(quantity) => setQuantity(product.code, quantity)}
            productName={product.name}
          />
          <p className="font-semibold whitespace-nowrap tabular-nums">{formatPrice(item.lineTotal)}</p>
        </div>
        <button
          type="button"
          onClick={() => removeItem(product.code)}
          className="-ml-2 inline-flex min-h-11 items-center gap-1.5 self-start rounded-full px-2 text-sm text-ink-muted hover:text-ink hover:underline"
        >
          <TrashIcon className="size-4" />
          Retirer<span className="sr-only"> {product.name} du panier</span>
        </button>
      </div>
    </li>
  )
}
