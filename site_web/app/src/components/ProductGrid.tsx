import type { Product } from '../data/types'
import { ProductCard } from './ProductCard'
import { Reveal } from './Reveal'

// Grille d'articles : 2 colonnes sur mobile, 3 dès 768 px, 4 dès 1024 px.

type Props = {
  products: Product[]
  headingLevel?: 'h2' | 'h3'
}

export function ProductGrid({ products, headingLevel = 'h3' }: Props) {
  return (
    <ul className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4 lg:gap-6">
      {products.map((product, index) => (
        <li key={product.code}>
          <Reveal index={index} className="h-full">
            <ProductCard product={product} headingLevel={headingLevel} />
          </Reveal>
        </li>
      ))}
    </ul>
  )
}
