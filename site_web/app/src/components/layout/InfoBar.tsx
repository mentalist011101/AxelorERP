import { useReducedMotion } from 'motion/react'
import { useEffect, useState } from 'react'
import { shop } from '../../data/catalogue'

// Bandeau d'information en haut de page, dans la teinte claire de l'accent : une phrase à la
// fois, qui change toutes les 4 s (sauf si l'on a demandé moins d'animations). Toutes les
// phrases sont des faits donnés par DLEC. Il est dans un repère <aside> nommé.

const MESSAGES = [
  shop.city === '' ? 'Livraison possible' : `Livraison à ${shop.city}`,
  'Paiement à la livraison ou par Mobile Money',
  'Commande en deux minutes sur WhatsApp',
  'Tous nos articles sont neufs',
]
const ROTATE_MS = 4000

export function InfoBar() {
  const reduceMotion = useReducedMotion() === true
  const [index, setIndex] = useState(0)

  useEffect(() => {
    if (reduceMotion) {
      return
    }
    const timer = window.setInterval(() => setIndex((value) => (value + 1) % MESSAGES.length), ROTATE_MS)
    return () => window.clearInterval(timer)
  }, [reduceMotion])

  return (
    <aside aria-label="Informations pratiques" className="bg-accent-tint text-sm font-semibold text-ink">
      <div className="page-x mx-auto flex h-9 max-w-content items-center justify-between gap-4">
        <p className="bq-tick m-0">
          {MESSAGES.map((message, position) => {
            let state = 'next'
            if (position === index) {
              state = 'on'
            } else if (position === (index - 1 + MESSAGES.length) % MESSAGES.length) {
              state = 'out'
            }
            return (
              <span key={message} data-state={state} aria-hidden={position !== index}>
                {message}
              </span>
            )
          })}
        </p>
        <p className="m-0 hidden font-medium opacity-80 md:block">Revendeurs : prix en lot sur WhatsApp</p>
      </div>
    </aside>
  )
}
