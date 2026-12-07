import { useId } from 'react'
import { useCart } from '../../cart/cart-context'
import { formatCount, formatPrice } from '../../lib/format'
import { Drawer } from '../Drawer'
import { CloseIcon } from '../icons'
import { AddedNotice } from './AddedNotice'
import { CartLine } from './CartLine'
import { CustomerFields } from './CustomerFields'
import { OrderActions } from './OrderActions'
import { EmptyCart } from './EmptyCart'

// Tiroir panier : confirmation d'ajout, lignes, total, nom et quartier, commande WhatsApp.

export function CartDrawer() {
  const cart = useCart()
  const titleId = useId()
  const isEmpty = cart.items.length === 0

  return (
    <Drawer open={cart.isOpen} onClose={cart.closeCart} labelledBy={titleId}>
      <header className="flex items-center justify-between gap-4 border-b border-line px-4 py-3 sm:px-6">
        <h2 id={titleId} className="font-display text-xl font-bold">
          Votre panier
          {isEmpty ? null : (
            <span className="ml-2 text-base font-semibold text-ink-muted">
              ({formatCount(cart.itemCount, 'article', 'articles')})
            </span>
          )}
        </h2>
        <button
          type="button"
          data-autofocus
          onClick={cart.closeCart}
          className="grid size-11 place-items-center rounded-full hover:bg-surface-muted"
          aria-label="Fermer le panier"
        >
          <CloseIcon />
        </button>
      </header>

      <div className="flex-1 overflow-y-auto px-4 py-4 sm:px-6">
        {cart.lastAdded !== null ? <AddedNotice product={cart.lastAdded} /> : null}
        {isEmpty ? (
          <EmptyCart onNavigate={cart.closeCart} />
        ) : (
          <>
            <ul className="divide-y divide-line">
              {cart.items.map((item) => (
                <CartLine key={item.product.code} item={item} />
              ))}
            </ul>
            <CustomerFields />
          </>
        )}
      </div>

      {isEmpty ? null : (
        <footer className="border-t border-line px-4 pt-4 pb-[max(1rem,env(safe-area-inset-bottom))] sm:px-6">
          <div className="flex items-baseline justify-between gap-4">
            <p className="font-semibold">Total</p>
            <p className="text-xl font-bold tabular-nums">{formatPrice(cart.total)}</p>
          </div>
          <p className="mt-1 text-sm text-ink-muted">
            Livraison et disponibilité confirmées sur WhatsApp. Paiement à la livraison ou par
            Mobile Money.
          </p>
          <OrderActions />
        </footer>
      )}
    </Drawer>
  )
}
