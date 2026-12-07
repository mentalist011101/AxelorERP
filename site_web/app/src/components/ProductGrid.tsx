import type { Product } from '../data/types'
import { ProductCard } from './ProductCard'
import { Reveal } from './Reveal'

// Grille d'articles : 2 colonnes sur mobile, 3 dès 768 px, 4 dès 1024 px.

type Props = {
  products: Product[]
  headingLevel?: 'h2' | 'h3'
  /** Sélection courte : 2 rangées pleines à chaque largeur (4, puis 6, puis 8 cartes). */
  twoRows?: boolean
}

function rowClass(index: number, twoRows: boolean): string | undefined {
  if (!twoRows || index < 4) {
    return undefined
  }
  if (index < 6) {
    return 'hidden md:block'
  }
  return 'hidden lg:block'
}

export function ProductGrid({ products, headingLevel = 'h3', twoRows = false }: Props) {
  return (
    <ul className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4 lg:gap-6">
      {products.map((product, index) => (
        <li key={product.code} className={rowClass(index, twoRows)}>
          <Reveal index={index} className="h-full">
            <ProductCard product={product} headingLevel={headingLevel} />
          </Reveal>
        </li>
      ))}
    </ul>
  )
}
