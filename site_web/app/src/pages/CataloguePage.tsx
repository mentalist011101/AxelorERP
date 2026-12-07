import { useMemo } from 'react'
import { useLocation, useSearchParams } from 'react-router'
import { ActiveFilters } from '../components/catalogue/ActiveFilters'
import { CategoryFilter } from '../components/catalogue/CategoryFilter'
import { NoResults } from '../components/catalogue/NoResults'
import { SearchBox } from '../components/catalogue/SearchBox'
import { SortSelect } from '../components/catalogue/SortSelect'
import { ProductGrid } from '../components/ProductGrid'
import { catalogue, families, familyName, findFamily } from '../data/catalogue'
import type { Product } from '../data/types'
import { EmptyCatalogueNotice } from '../home/EmptyCatalogueNotice'
import { usePageTitle } from '../hooks/usePageTitle'
import { formatCount } from '../lib/format'
import { isSortKey, matchesQuery, sortProducts, type SortKey } from '../lib/search'

// Catalogue : recherche instantanée, filtre par famille, tri. L'état est dans l'URL
// (?famille=VEL&q=velo&tri=prix-croissant) pour pouvoir partager un lien filtré.

function filterProducts(familyCode: string | null, query: string): Product[] {
  const result: Product[] = []
  for (const product of catalogue.products) {
    const inFamily = familyCode === null || product.category === familyCode
    if (inFamily && matchesQuery(product, familyName(product.category), query)) {
      result.push(product)
    }
  }
  return result
}

/** Lit l'état du catalogue dans l'URL ; une famille inconnue est ignorée. */
function useCatalogueParams() {
  const [searchParams, setSearchParams] = useSearchParams()
  const requestedFamily = searchParams.get('famille')
  const family = findFamily(requestedFamily)
  const query = searchParams.get('q') ?? ''
  const requestedSort = searchParams.get('tri')
  const sort: SortKey = isSortKey(requestedSort) ? requestedSort : 'catalogue'

  function update(name: string, value: string | null) {
    setSearchParams(
      (previous) => {
        const next = new URLSearchParams(previous)
        if (value === null || value === '') {
          next.delete(name)
        } else {
          next.set(name, value)
        }
        return next
      },
      { replace: true, preventScrollReset: true },
    )
  }

  return { family, query, sort, update }
}

export function CataloguePage() {
  const location = useLocation()
  const state = location.state as { focusSearch?: boolean } | null
  const { family, query, sort, update } = useCatalogueParams()
  const familyCode = family === undefined ? null : family.code

  const products = useMemo(() => {
    const filtered = filterProducts(familyCode, query)
    return sortProducts(filtered, sort)
  }, [familyCode, query, sort])

  usePageTitle(family === undefined ? 'Catalogue' : family.name)

  if (catalogue.products.length === 0) {
    return (
      <div className="page-x mx-auto max-w-content py-12">
        <EmptyCatalogueNotice headingLevel="h1" />
      </div>
    )
  }

  const title = family === undefined ? 'Catalogue' : family.name

  return (
    <div className="page-x mx-auto max-w-content pt-8 pb-16 lg:pt-12 lg:pb-24">
      <h1 className="text-display">{title}</h1>
      <div className="mt-6 max-w-xl">
        <SearchBox value={query} onChange={(value) => update('q', value)} focusRequest={state?.focusSearch === true ? location.key : null} />
      </div>
      <div className="mt-4">
        <CategoryFilter
          families={families}
          totalCount={catalogue.products.length}
          activeCode={familyCode}
          onChange={(code) => update('famille', code)}
        />
      </div>

      <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
        <p aria-live="polite" className="font-semibold">
          {formatCount(products.length, 'article', 'articles')}
        </p>
        <SortSelect value={sort} onChange={(value) => update('tri', value === 'catalogue' ? null : value)} />
      </div>
      <ActiveFilters
        familyLabel={family === undefined ? null : family.name}
        query={query}
        onClearFamily={() => update('famille', null)}
        onClearQuery={() => update('q', null)}
      />

      <div className="mt-6">
        {products.length === 0 ? (
          <NoResults query={query} onClear={() => update('q', null)} />
        ) : (
          <ProductGrid key={`${familyCode ?? 'tout'}-${sort}`} products={products} headingLevel="h2" />
        )}
      </div>
    </div>
  )
}
