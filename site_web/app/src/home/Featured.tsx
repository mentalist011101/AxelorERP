import { ButtonLink } from '../components/Button'
import { ArrowRightIcon } from '../components/icons'
import { ProductGrid } from '../components/ProductGrid'
import { SectionHeading } from '../components/SectionHeading'
import { featuredProducts } from '../data/catalogue'

// Sélection d'articles : un par famille à tour de rôle (4 sur mobile, 6 sur tablette, 8 au-delà).

export function Featured() {
  const products = featuredProducts(8)
  if (products.length === 0) {
    return null
  }
  const seeAll = (
    <ButtonLink to="/catalogue" variant="outline" size="sm">
      Voir tout le catalogue
      <ArrowRightIcon className="size-4" />
    </ButtonLink>
  )
  return (
    <section aria-labelledby="selection-titre" className="page-x section-y mx-auto max-w-content">
      <SectionHeading
        id="selection-titre"
        number="03"
        title="Notre sélection"
        intro="Un aperçu de chaque famille. Les prix sont en FCFA."
        action={seeAll}
      />
      <ProductGrid products={products} twoRows />
    </section>
  )
}
