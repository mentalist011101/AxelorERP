import { useReducedMotion } from 'motion/react'
import { useRef } from 'react'
import { ArrowRightIcon, ChevronLeftIcon } from '../../components/icons'
import { ProductCard } from '../../components/ProductCard'
import { formatPrice } from '../../lib/format'
import { SMALL_PRICE_LIMIT, smallPriceProducts } from '../boutique-data'

// « Moins de 20 000 FCFA » : les petits prix du catalogue, dans une rangée qui défile au doigt
// ou avec ses deux boutons.

export function ProductRail() {
  const listRef = useRef<HTMLUListElement>(null)
  const reduceMotion = useReducedMotion() === true
  const products = smallPriceProducts()
  if (products.length === 0) {
    return null
  }

  function scrollBy(direction: 1 | -1) {
    const list = listRef.current
    const first = list?.firstElementChild
    if (list === null || list === undefined || !(first instanceof HTMLElement)) {
      return
    }
    list.scrollBy({ left: direction * (first.offsetWidth + 16), behavior: reduceMotion ? 'auto' : 'smooth' })
  }

  return (
    <section className="bq-section" style={{ paddingTop: 0 }} aria-labelledby="petits-prix-titre">
      <div className="bq-w">
        <div className="bq-hd">
          <div>
            <h2 id="petits-prix-titre" className="bq-h2">
              Moins de {formatPrice(SMALL_PRICE_LIMIT)}
            </h2>
            <p className="bq-lead">Les petits achats du quotidien, à ajouter à votre commande.</p>
          </div>
          <div className="flex gap-2">
            <button type="button" className="bq-round" aria-label="Petits prix précédents" onClick={() => scrollBy(-1)}>
              <ChevronLeftIcon />
            </button>
            <button type="button" className="bq-round" aria-label="Petits prix suivants" onClick={() => scrollBy(1)}>
              <ArrowRightIcon />
            </button>
          </div>
        </div>
        <ul ref={listRef} className="bq-rail">
          {products.map((product) => (
            <li key={product.code}>
              <ProductCard product={product} imageSizes="rail" />
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
