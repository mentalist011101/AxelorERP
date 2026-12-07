import { useCart } from '../../cart/cart-context'
import { shop } from '../../data/catalogue'
import { buildOrderMessage, type OrderLine } from '../../lib/whatsapp'
import { WhatsAppButton } from '../WhatsAppButton'

// Bouton de commande du panier (seul bouton plein accent de l'écran) et retour aux achats.

export function OrderActions() {
  const cart = useCart()

  const lines: OrderLine[] = cart.items.map((item) => ({
    code: item.product.code,
    name: item.product.name,
    quantity: item.quantity,
    unitPrice: item.product.price,
  }))
  const message = buildOrderMessage({
    shopName: shop.name,
    lines,
    customerName: cart.customerName,
    district: cart.district,
  })

  return (
    <div className="mt-4 grid gap-2">
      <WhatsAppButton tone="accent" label="Commander sur WhatsApp" message={message} fullWidth />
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
