import { useCart } from '../../cart/cart-context'
import { shop } from '../../data/catalogue'
import { buildOrderMessage, orderLineFor, type OrderLine } from '../../lib/whatsapp'
import { WhatsAppButton } from '../WhatsAppButton'

// Bouton de commande du panier (seul bouton plein accent de l'écran) et retour aux achats.

export function OrderActions() {
  const cart = useCart()

  const lines: OrderLine[] = []
  for (const item of cart.items) {
    lines.push(orderLineFor(item.product, item.quantity))
  }
  const message = buildOrderMessage({
    shopName: shop.name,
    lines,
    customerName: cart.customerName,
    district: cart.district,
  })

  return (
    <div className="mt-3 grid gap-1">
      <WhatsAppButton tone="whatsapp" label="Commander sur WhatsApp" message={message} fullWidth />
      <button
        type="button"
        onClick={cart.closeCart}
        className="min-h-11 rounded-full text-sm font-semibold text-ink underline-offset-4 hover:underline"
      >
        Continuer mes achats
      </button>
    </div>
  )
}
