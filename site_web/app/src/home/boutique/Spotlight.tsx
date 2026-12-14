import { useReducedMotion } from 'motion/react'
import { useEffect, useRef, type CSSProperties } from 'react'
import { Link } from 'react-router'
import { useCart } from '../../cart/cart-context'
import { PlusIcon } from '../../components/icons'
import { Photo } from '../../components/Photo'
import { displayName, formatPrice } from '../../lib/format'
import { availabilityKicker, productImage, spotlightProduct } from '../boutique-data'

// Projecteur : un article phare, sur fond blanc, qui grandit pendant qu'on défile ; son nom,
// son prix et ses boutons apparaissent l'un après l'autre. Avec « réduire les animations »,
// tout est affiché d'emblée et la section garde sa hauteur normale.

const PRODUCT = spotlightProduct()
const LINES = 4

export function Spotlight() {
  const { addItem } = useCart()
  const reduceMotion = useReducedMotion() === true
  const sectionRef = useRef<HTMLElement>(null)

  useEffect(() => {
    const section = sectionRef.current
    if (section === null) {
      return
    }
    if (reduceMotion) {
      section.style.setProperty('--s', '1')
      for (let line = 1; line <= LINES; line += 1) {
        section.style.setProperty(`--o${line}`, '1')
      }
      return
    }
    let frame = 0
    const update = () => {
      frame = 0
      const box = section.getBoundingClientRect()
      const travel = Math.max(1, box.height - window.innerHeight)
      const progress = Math.max(0, Math.min(1, -box.top / travel))
      section.style.setProperty('--s', (0.82 + 0.18 * Math.min(1, progress * 2.2)).toFixed(3))
      for (let line = 1; line <= LINES; line += 1) {
        const opacity = Math.max(0, Math.min(1, (progress - 0.12 * line) * 5))
        section.style.setProperty(`--o${line}`, opacity.toFixed(2))
      }
    }
    const onScroll = () => {
      if (frame === 0) {
        frame = requestAnimationFrame(update)
      }
    }
    update()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
    }
  }, [reduceMotion])

  if (PRODUCT === null) {
    return null
  }
  const image = productImage(PRODUCT)
  if (image === null) {
    return null
  }
  const href = `/article/${PRODUCT.slug}`
  const name = displayName(PRODUCT.name)

  return (
    <section ref={sectionRef} className="bq-spot" aria-labelledby="projecteur-titre">
      <div className="bq-spot-stick">
        <div className="bq-w bq-spot-in">
          <div className="bq-spot-ph">
            <Photo image={image.image} alt="" sizes="hero" />
            {image.isIllustrative ? <span className="bq-il">Photo d’illustration</span> : null}
          </div>
          <div>
            <h2 id="projecteur-titre" className="bq-spot-title bq-ln" style={{ '--o': 'var(--o1)' } as CSSProperties}>
              {name}
            </h2>
            <span className="bq-price bq-spot-price bq-ln" style={{ '--o': 'var(--o2)' } as CSSProperties}>
              {formatPrice(PRODUCT.price)}
            </span>
            <p className="bq-spot-note bq-ln" style={{ '--o': 'var(--o3)' } as CSSProperties}>
              Neuf. {availabilityKicker(PRODUCT)}. Payez à la livraison ou par Mobile Money.
            </p>
            <div className="bq-acts bq-ln" style={{ '--o': 'var(--o4)' } as CSSProperties}>
              <button
                type="button"
                className="bq-btn bq-btn-accent"
                onClick={() => addItem(PRODUCT, 1)}
                aria-label={`Ajouter ${PRODUCT.name} au panier`}
              >
                <PlusIcon />
                Ajouter au panier
              </button>
              <Link className="bq-btn bq-btn-line" to={href}>
                Voir l’article
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
