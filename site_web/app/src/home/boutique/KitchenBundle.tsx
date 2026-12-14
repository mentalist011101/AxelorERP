import { useReducedMotion } from 'motion/react'
import { useEffect, useRef, useState } from 'react'
import { useCart } from '../../cart/cart-context'
import { BagIcon } from '../../components/icons'
import { Photo } from '../../components/Photo'
import { displayName, formatPrice } from '../../lib/format'
import { kitchenBundle, productImage } from '../boutique-data'

// « Équipez la cuisine en une seule commande » : on coche les articles voulus, le total
// (simple somme des prix affichés, aucune remise) se met à jour, puis tout part au panier.

const BUNDLE = kitchenBundle()
const COUNT_UP_MS = 400
const HAS_ILLUSTRATION = BUNDLE.some((product) => productImage(product)?.isIllustrative === true)

export function KitchenBundle() {
  const { addItem } = useCart()
  const reduceMotion = useReducedMotion() === true
  const [selected, setSelected] = useState<Set<string>>(() => new Set(BUNDLE.map((product) => product.code)))
  const totalRef = useRef<HTMLElement>(null)
  const shownTotal = useRef<number | null>(null)

  const chosen = BUNDLE.filter((product) => selected.has(product.code))
  const total = chosen.reduce((sum, product) => sum + product.price, 0)

  // Le total compte jusqu'à sa nouvelle valeur (direct si l'on a demandé moins d'animations).
  useEffect(() => {
    const element = totalRef.current
    if (element === null) {
      return
    }
    const from = shownTotal.current ?? total
    shownTotal.current = total
    if (reduceMotion || from === total) {
      element.textContent = formatPrice(total)
      return
    }
    const start = performance.now()
    let frame = 0
    const step = (now: number) => {
      const progress = Math.min(1, (now - start) / COUNT_UP_MS)
      element.textContent = formatPrice(Math.round(from + (total - from) * progress))
      if (progress < 1) {
        frame = requestAnimationFrame(step)
      }
    }
    frame = requestAnimationFrame(step)
    return () => cancelAnimationFrame(frame)
  }, [total, reduceMotion])

  if (BUNDLE.length === 0) {
    return null
  }

  function toggle(code: string) {
    setSelected((previous) => {
      const next = new Set(previous)
      if (next.has(code)) {
        next.delete(code)
      } else {
        next.add(code)
      }
      return next
    })
  }

  return (
    <section className="bq-section bq-band" aria-labelledby="cuisine-titre">
      <div className="bq-w bq-bundle">
        <div>
          <h2 id="cuisine-titre" className="bq-h2">
            Équipez la cuisine en une seule commande
          </h2>
          <p className="bq-lead">Cochez ce qu’il vous faut : le total se met à jour, puis tout part dans le panier d’un coup.</p>
          <ul className="bq-bl">
            {BUNDLE.map((product) => {
              const image = productImage(product)
              return (
                <li key={product.code}>
                  <label>
                    <input type="checkbox" checked={selected.has(product.code)} onChange={() => toggle(product.code)} />
                    {image === null ? null : <Photo image={image.image} alt="" sizes="thumbnail" />}
                    <span className="bq-n">{displayName(product.name)}</span>
                    <span className="bq-price">{formatPrice(product.price)}</span>
                  </label>
                </li>
              )
            })}
          </ul>
          <div className="bq-btot">
            <span>
              Total de la sélection<small>Prix des articles additionnés</small>
            </span>
            <b ref={totalRef} aria-live="polite">
              {formatPrice(total)}
            </b>
          </div>
          <button
            type="button"
            className="bq-btn bq-btn-accent"
            disabled={chosen.length === 0}
            onClick={() => {
              for (const product of chosen) {
                addItem(product, 1)
              }
            }}
          >
            <BagIcon />
            Ajouter la sélection au panier
          </button>
        </div>
        <div className="bq-coll-wrap">
        <div className="bq-coll" aria-hidden="true">
          {BUNDLE.map((product) => {
            const image = productImage(product)
            if (image === null) {
              return null
            }
            return (
              <Photo
                key={product.code}
                image={image.image}
                alt=""
                sizes="family"
                className={selected.has(product.code) ? '' : 'is-off'}
              />
            )
          })}
        </div>
          {HAS_ILLUSTRATION ? <p className="bq-note">Photos d’illustration</p> : null}
        </div>
      </div>
    </section>
  )
}
