import { useCart } from '../../cart/cart-context'
import { hasPrice, shop } from '../../data/catalogue'
import type { Product } from '../../data/types'
import { formatPrice } from '../../lib/format'
import { buildDirectOrderMessage, buildPriceRequest } from '../../lib/whatsapp'
import { Button } from '../Button'
import { BagIcon, CheckIcon } from '../icons'
import { QuantityStepper } from '../QuantityStepper'
import { WhatsAppButton } from '../WhatsAppButton'

// Bloc d'achat de la fiche : quantité, total estimé, commande directe sur WhatsApp
// (bouton accent) et ajout au panier (bouton contour).
// La quantité appartient à la page : la barre d'achat collante utilise la même.

type Props = {
  product: Product
  id: string
  quantity: number
  onQuantityChange: (quantity: number) => void
}

/** Article sans prix : on propose seulement de demander le prix. */
function PriceOnRequest({ product, id }: { product: Product; id: string }) {
  return (
    <div id={id} className="mt-6 rounded-[1.5rem] border border-line bg-surface p-4 sm:p-5">
      <p className="text-ink-muted">Le prix de cet article vous est communiqué sur WhatsApp.</p>
      <WhatsAppButton
        tone="accent"
        label="Demander le prix sur WhatsApp"
        message={buildPriceRequest(shop.name, product)}
        fullWidth
        className="mt-4"
      />
    </div>
  )
}

export function BuyBox({ product, id, quantity, onQuantityChange }: Props) {
  const { addItem, quantityOf } = useCart()

  if (!hasPrice(product)) {
    return <PriceOnRequest product={product} id={id} />
  }

  const inCart = quantityOf(product.code)

  return (
    <div id={id} className="mt-6 rounded-[1.5rem] border border-line bg-surface p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <QuantityStepper value={quantity} onChange={onQuantityChange} productName={product.name} />
        {quantity > 1 ? (
          <p className="font-semibold tabular-nums">
            Total : <span className="whitespace-nowrap">{formatPrice(product.price * quantity)}</span>
          </p>
        ) : null}
      </div>
      {product.availability === 'sur_commande' ? (
        <p className="mt-3 text-sm text-ink-muted">
          Cet article est sur commande : vous pouvez le commander, nous vous confirmons le délai sur
          WhatsApp.
        </p>
      ) : null}
      <div className="mt-4 grid gap-3">
        <Button variant="accent" fullWidth onClick={() => addItem(product, quantity)}>
          <BagIcon />
          {inCart > 0 ? 'Ajouter encore' : 'Ajouter au panier'}
        </Button>
        <WhatsAppButton
          tone="whatsapp"
          label="Commander directement sur WhatsApp"
          message={buildDirectOrderMessage(shop.name, product, quantity)}
          fullWidth
        />
      </div>
      {inCart > 0 ? (
        <p className="mt-3 flex items-center gap-1.5 text-sm font-semibold text-success">
          <CheckIcon className="size-4" />
          Déjà {inCart} dans votre panier
        </p>
      ) : null}
    </div>
  )
}
