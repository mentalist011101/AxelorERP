import { ButtonLink } from '../components/Button'
import { ArrowRightIcon } from '../components/icons'
import { ProductCard } from '../components/ProductCard'
import { RAIL_ITEM, Rail } from '../components/Rail'
import { Reveal } from '../components/Reveal'
import { SectionHeading } from '../components/SectionHeading'
import { featuredProducts } from '../data/catalogue'

// Sélection d'articles : un par famille à tour de rôle, dans une rangée qui défile au doigt
// ou avec ses deux boutons (RETOURS.md, 2026-12-10, idée Nike). Le titre reste « Notre
// sélection » : sans données de ventes, « Les plus demandés » serait une promesse inventée.

const FEATURED_COUNT = 8

export function Featured() {
  const products = featuredProducts(FEATURED_COUNT)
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
    <section aria-labelledby="selection-titre" className="page-x mx-auto w-full max-w-content">
      <SectionHeading
        id="selection-titre"
        number="03"
        title="Notre sélection"
        intro="Un aperçu de chaque famille, à faire défiler. Les prix sont en FCFA."
        action={seeAll}
      />
      {/* La rangée apparaît d'un bloc au défilement : carte par carte, celles qui dépassent
          au bord resteraient invisibles. */}
      <Reveal>
        <Rail previousLabel="Articles précédents de la sélection" nextLabel="Articles suivants de la sélection">
          {products.map((product) => (
            <li key={product.code} className={RAIL_ITEM}>
              <ProductCard product={product} imageSizes="rail" />
            </li>
          ))}
        </Rail>
      </Reveal>
    </section>
  )
}
