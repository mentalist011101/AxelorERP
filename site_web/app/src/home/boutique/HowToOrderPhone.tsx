import { useReducedMotion } from 'motion/react'
import { useEffect, useRef, useState } from 'react'
import { catalogue, shop } from '../../data/catalogue'
import { buildOrderMessage, orderLineFor } from '../../lib/whatsapp'

// « Commander prend deux minutes » : trois étapes, à côté d'un téléphone qui montre un message
// au vrai format du panier, puis une réponse. C'est un exemple, marqué comme tel.

const SHOP_NAME = shop.name === '' ? 'DLEC' : shop.name

/** Exemple : les deux premiers articles à prix connu, le second en deux exemplaires. */
function exampleMessage(): string | null {
  const priced = catalogue.products.filter((product) => product.price > 0)
  const first = priced[0]
  if (first === undefined) {
    return null
  }
  const lines = [orderLineFor(first, 1)]
  const cheap = priced.filter((product) => product.code !== first.code).sort((a, b) => a.price - b.price)[0]
  if (cheap !== undefined) {
    lines.push(orderLineFor(cheap, 2))
  }
  return buildOrderMessage({ shopName: shop.name, lines, customerName: '', district: '' })
}

const MESSAGE = exampleMessage()
const TYPING_AT_MS = 900
const REPLY_AT_MS = 2600

type Stage = 'idle' | 'sent' | 'typing' | 'replied'

export function HowToOrderPhone() {
  const reduceMotion = useReducedMotion() === true
  const screenRef = useRef<HTMLDivElement>(null)
  const [stage, setStage] = useState<Stage>('idle')

  // La conversation se joue une fois, quand le téléphone entre à l'écran.
  useEffect(() => {
    const screen = screenRef.current
    if (screen === null) {
      return
    }
    const timers: number[] = []
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) {
          return
        }
        observer.disconnect()
        if (reduceMotion) {
          setStage('replied')
          return
        }
        setStage('sent')
        timers.push(window.setTimeout(() => setStage('typing'), TYPING_AT_MS))
        timers.push(window.setTimeout(() => setStage('replied'), REPLY_AT_MS))
      },
      { threshold: 0.25 },
    )
    observer.observe(screen)
    return () => {
      observer.disconnect()
      for (const timer of timers) {
        window.clearTimeout(timer)
      }
    }
  }, [reduceMotion])

  return (
    <section id="commander" className="bq-section" style={{ background: 'var(--color-surface-muted)' }} aria-labelledby="commander-titre">
      <div className="bq-w bq-how">
        <div>
          <h2 id="commander-titre" className="bq-h2">
            Commander prend deux minutes
          </h2>
          <p className="bq-lead">Pas de compte à créer, pas de carte bancaire. Vous écrivez à {SHOP_NAME} comme à un ami.</p>
          <ol className="bq-steps">
            <li>
              <span>
                <b>Remplissez votre panier</b>
                <span>Choisissez les articles et les quantités, depuis le téléphone ou l’ordinateur.</span>
              </span>
            </li>
            <li>
              <span>
                <b>Envoyez le message sur WhatsApp</b>
                <span>Il est déjà écrit : articles, quantités, total et votre quartier.</span>
              </span>
            </li>
            <li>
              <span>
                <b>Recevez, puis payez</b>
                <span>
                  {SHOP_NAME} confirme la disponibilité et la livraison. Vous payez à la réception ou par Mobile Money.
                </span>
              </span>
            </li>
          </ol>
        </div>
        {MESSAGE === null ? null : (
          <figure className="m-0">
            <div className="bq-phone" aria-hidden="true">
              <div className="bq-scr" ref={screenRef}>
                <div className="bq-scr-top">
                  <i>{SHOP_NAME.slice(0, 4)}</i>
                  <span>
                    {SHOP_NAME}
                    <small>{shop.city === '' ? 'Boutique' : `Boutique à ${shop.city}`}</small>
                  </span>
                </div>
                <div className="bq-msgs">
                  <div className="bq-bub bq-bub-me" data-on={stage !== 'idle'}>
                    {MESSAGE}
                  </div>
                  {stage === 'typing' ? (
                    <div className="bq-typing">
                      <i />
                      <i />
                      <i />
                    </div>
                  ) : null}
                  <div className="bq-bub bq-bub-them" data-on={stage === 'replied'}>
                    Bonjour ! Les articles sont disponibles. Dans quel quartier faut-il livrer ?
                  </div>
                </div>
              </div>
            </div>
            <figcaption className="bq-note">Exemple de conversation.</figcaption>
          </figure>
        )}
      </div>
    </section>
  )
}
