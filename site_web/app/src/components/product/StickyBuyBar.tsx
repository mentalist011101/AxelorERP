import { AnimatePresence, m } from 'motion/react'
import { useEffect } from 'react'
import { hasPrice, hasWhatsApp, shop } from '../../data/catalogue'
import type { Product } from '../../data/types'
import { useScreenPosition } from '../../hooks/useScreenPosition'
import { displayName, formatPrice } from '../../lib/format'
import { EASE_SOFT } from '../../lib/motion'
import { buildDirectOrderMessage } from '../../lib/whatsapp'
import { WhatsAppButton } from '../WhatsAppButton'

// Barre d'achat collante, sur mobile uniquement : elle apparaît quand le bloc d'achat
// est sorti de l'écran par le haut. Elle reprend la quantité choisie dans le bloc d'achat
// (état partagé par la page) : la commande envoyée est la même des deux côtés.
// Pour qu'elle ne masque jamais le pied de page, la page reçoit une marge basse
// de la hauteur de la barre (classe has-sticky-bar).

type Props = {
  product: Product
  buyBoxId: string
  quantity: number
}

export function StickyBuyBar({ product, buyBoxId, quantity }: Props) {
  const buyBoxPosition = useScreenPosition(buyBoxId)
  // Sans prix ou sans numéro WhatsApp, la barre n'aurait rien d'utile à proposer.
  const isUseful = hasPrice(product) && hasWhatsApp()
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

  const message = buildDirectOrderMessage(shop.name, product, quantity)
  const total = product.price * quantity
  const summary = `${quantity} × ${displayName(product.name)}`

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
              <p className="truncate text-sm text-ink-muted">{summary}</p>
              <p className="font-bold whitespace-nowrap tabular-nums">{formatPrice(total)}</p>
            </div>
            <WhatsAppButton tone="whatsapp" size="sm" label="Commander" message={message} className="shrink-0" />
          </div>
        </m.div>
      ) : null}
    </AnimatePresence>
  )
}
