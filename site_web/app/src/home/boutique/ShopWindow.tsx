import { Link } from 'react-router'
import { ArrowRightIcon } from '../../components/icons'
import { ProductCard } from '../../components/ProductCard'
import { catalogue } from '../../data/catalogue'
import { formatCount } from '../../lib/format'
import { shopWindowProducts } from '../boutique-data'

// « Toute la boutique » : les huit articles les plus chers, puis le lien vers le catalogue.

export function ShopWindow() {
  const products = shopWindowProducts()
  if (products.length === 0) {
    return null
  }
  const total = catalogue.products.length
  return (
    <section className="bq-section" aria-labelledby="boutique-titre">
      <div className="bq-w">
        <div className="bq-hd">
          <div>
            <h2 id="boutique-titre" className="bq-h2">
              Toute la boutique
            </h2>
            <p className="bq-lead">{formatCount(total, 'article neuf', 'articles neufs')}, prix affichés en FCFA.</p>
          </div>
          <Link className="bq-more" to="/catalogue">
            Filtrer et trier
            <ArrowRightIcon className="size-[1.125rem]" />
          </Link>
        </div>
        <ul className="bq-grid">
          {products.map((product) => (
            <li key={product.code}>
              <ProductCard product={product} />
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
