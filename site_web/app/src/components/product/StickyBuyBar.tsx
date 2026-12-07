import { AnimatePresence, m } from 'motion/react'
import { useEffect } from 'react'
import { hasPrice, shop } from '../../data/catalogue'
import type { Product } from '../../data/types'
import { useScreenPosition } from '../../hooks/useScreenPosition'
import { EASE_SOFT } from '../../lib/motion'
import { buildOrderMessage } from '../../lib/whatsapp'
import { Price } from '../Price'
import { WhatsAppButton } from '../WhatsAppButton'

// Barre d'achat collante, sur mobile uniquement : elle apparaît quand le bloc d'achat
// est sorti de l'écran par le haut. Pour qu'elle ne masque jamais le pied de page,
// la page reçoit une marge basse de la hauteur de la barre (classe has-sticky-bar).

type Props = {
  product: Product
  buyBoxId: string
}

export function StickyBuyBar({ product, buyBoxId }: Props) {
  const buyBoxPosition = useScreenPosition(buyBoxId)
  // Sans prix ou sans numéro WhatsApp, la barre n'aurait rien d'utile à proposer.
  const isUseful = hasPrice(product) && shop.whatsappNumber !== ''
  const isVisible = isUseful && buyBoxPosition === 'above'

  useEffect(() => {
    if (!isUseful) {
      return
    }
    document.body.classList.add('has-sticky-bar')
    return () => document.body.classList.remove('has-sticky-bar')
  }, [isUseful])

  if (!isUseful) {
    return null
  }

  const message = buildOrderMessage({
    shopName: shop.name,
    lines: [{ code: product.code, name: product.name, quantity: 1, unitPrice: product.price }],
    customerName: '',
    district: '',
  })

  return (
    <AnimatePresence>
      {isVisible ? (
        <m.div
          className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-surface/95 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-overlay backdrop-blur lg:hidden"
          initial={{ y: '100%' }}
          animate={{ y: 0 }}
          exit={{ y: '100%' }}
          transition={{ duration: 0.24, ease: EASE_SOFT }}
        >
          <div className="mx-auto flex max-w-content items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="truncate text-sm text-ink-muted">{product.name}</p>
              <Price product={product} className="font-bold" />
            </div>
            <WhatsAppButton tone="accent" size="sm" label="Commander" message={message} className="shrink-0" />
          </div>
        </m.div>
      ) : null}
    </AnimatePresence>
  )
}
