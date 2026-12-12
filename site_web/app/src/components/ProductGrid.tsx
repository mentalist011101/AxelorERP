import type { Product } from '../data/types'
import type { PhotoLoad } from './Photo'
import { ProductCard } from './ProductCard'
import { Reveal } from './Reveal'

// Grille d'articles : 2 colonnes sur mobile, 3 dès 768 px, 4 dès 1024 px.

type Props = {
  products: Product[]
  headingLevel?: 'h2' | 'h3'
  /**
   * Nombre de cartes du haut de la grille dont la photo se charge tout de suite (première
   * rangée visible à l'ouverture ; critique 7, m63). La première est en priorité haute :
   * c'est l'élément le plus grand de l'écran (LCP). 0 : tout en lazy.
   */
  eagerCount?: number
}

/** Chargement de la photo de la carte à la place « index ». */
function photoLoadAt(index: number, eagerCount: number): PhotoLoad {
  if (index >= eagerCount) {
    return 'lazy'
  }
  if (index === 0) {
    return 'priority'
  }
  return 'eager'
}

export function ProductGrid({ products, headingLevel = 'h3', eagerCount = 0 }: Props) {
  return (
    <ul className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4 lg:gap-6">
      {products.map((product, index) => (
        <li key={product.code}>
          <Reveal index={index} className="h-full">
            <ProductCard product={product} headingLevel={headingLevel} photoLoad={photoLoadAt(index, eagerCount)} />
          </Reveal>
        </li>
      ))}
    </ul>
  )
}
