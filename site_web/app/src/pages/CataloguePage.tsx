import { useCallback, useDeferredValue, useEffect, useMemo, useRef } from 'react'
import { useLocation, useSearchParams } from 'react-router'
import { ActiveFilters } from '../components/catalogue/ActiveFilters'
import { CategoryFilter } from '../components/catalogue/CategoryFilter'
import { NoResults } from '../components/catalogue/NoResults'
import { SearchBox } from '../components/catalogue/SearchBox'
import { ShowMore } from '../components/catalogue/ShowMore'
import { SortSelect } from '../components/catalogue/SortSelect'
import { ProductGrid } from '../components/ProductGrid'
import { catalogue, families, familyName, findFamily } from '../data/catalogue'
import type { Product } from '../data/types'
import { EmptyCatalogueNotice } from '../home/EmptyCatalogueNotice'
import { usePageTitle } from '../hooks/usePageTitle'
import { useSearchText } from '../hooks/useSearchText'
import { nextVisibleCount, useVisibleCount } from '../hooks/useVisibleCount'
import { formatCount } from '../lib/format'
import { findExactCode, isSortKey, matchesQuery, sortProducts, type SortKey } from '../lib/search'

// Catalogue : recherche instantanée, filtre par famille, tri. L'état est dans l'URL
// (?famille=VEL&q=velo&tri=prix-croissant) pour pouvoir partager un lien filtré.

/**
 * Cartes dont la photo se charge tout de suite : la première rangée à 1024 px et plus
 * (4 colonnes), les deux premières rangées sur mobile (la seconde y affleure l'écran).
 * Les suivantes restent en lazy (critique 7, m63).
 */
const FIRST_ROW_COUNT = 4

function filterProducts(familyCode: string | null, query: string): Product[] {
  // Une référence exacte prime sur la recherche par mots.
  const exactMatch = findExactCode(catalogue.products, query)
  if (exactMatch !== undefined) {
    const exactInFamily = familyCode === null || exactMatch.category === familyCode
    return exactInFamily ? [exactMatch] : []
  }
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

  const update = useCallback(
    (name: string, value: string | null) => {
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
    },
    [setSearchParams],
  )

  return { family, query, sort, update }
}

/** Après « Afficher plus », le focus va au lien du premier article ajouté (rang `index`). */
function focusProductAt(list: HTMLElement | null, index: number): void {
  if (list === null) {
    return
  }
  const items = list.querySelectorAll('li')
  const item = items.item(index)
  const link = item?.querySelector('a')
  link?.focus()
}

export function CataloguePage() {
  const location = useLocation()
  const state = location.state as { focusSearch?: boolean } | null
  const { family, query, sort, update } = useCatalogueParams()
  const familyCode = family === undefined ? null : family.code

  const writeUrlQuery = useCallback((value: string) => update('q', value), [update])
  const [searchText, setSearchText] = useSearchText(query, writeUrlQuery)
  // Le filtrage suit la frappe sans jamais la ralentir : React le calcule en tâche de fond.
  const deferredSearch = useDeferredValue(searchText)

  const products = useMemo(() => {
    const filtered = filterProducts(familyCode, deferredSearch)
    return sortProducts(filtered, sort)
  }, [familyCode, deferredSearch, sort])

  // 24 articles d'abord, puis 24 de plus à la demande (critique 5, M10). Le compteur, la
  // recherche et les filtres portent toujours sur tout le catalogue.
  const resetKey = `${familyCode ?? 'tout'}|${sort}|${deferredSearch}`
  const { visibleCount, showMore } = useVisibleCount(resetKey, products.length)
  // Premier affichage (24, ou tout s'il resterait 8 articles ou moins : critique 6, m61).
  const firstCount = nextVisibleCount(0, products.length)
  const visibleProducts = products.slice(0, visibleCount)

  const gridRef = useRef<HTMLDivElement>(null)
  const focusIndexRef = useRef<number | null>(null)
  useEffect(() => {
    const index = focusIndexRef.current
    if (index === null) {
      return
    }
    focusIndexRef.current = null
    focusProductAt(gridRef.current, index)
  }, [visibleCount])

  usePageTitle(family === undefined ? 'Catalogue' : family.name)

  if (catalogue.products.length === 0) {
    return (
      <div className="page-x mx-auto max-w-content py-12">
        <EmptyCatalogueNotice headingLevel="h1" />
      </div>
    )
  }

  const title = family === undefined ? 'Catalogue' : family.name

  function handleShowMore() {
    // Le premier article ajouté est celui qui suit le dernier affiché.
    focusIndexRef.current = visibleCount
    showMore()
  }

  function clearSearch() {
    setSearchText('')
    update('q', null)
  }

  return (
    <div className="page-x mx-auto max-w-content pt-8 pb-16 lg:pt-12 lg:pb-24">
      <h1 className="text-display">{title}</h1>
      <div className="mt-6 max-w-xl">
        <SearchBox
          value={searchText}
          onChange={setSearchText}
          onSubmit={() => update('q', searchText)}
          onClear={clearSearch}
          focusRequest={state?.focusSearch === true ? location.key : null}
        />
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
      <ActiveFilters query={deferredSearch} onClearQuery={clearSearch} />

      <div className="mt-6" ref={gridRef}>
        {products.length === 0 ? (
          <NoResults query={deferredSearch} onClear={clearSearch} />
        ) : (
          <ProductGrid
            key={`${familyCode ?? 'tout'}-${sort}`}
            products={visibleProducts}
            headingLevel="h2"
            eagerCount={FIRST_ROW_COUNT}
          />
        )}
      </div>
      {products.length > firstCount ? (
        <ShowMore
          visibleCount={visibleCount}
          totalCount={products.length}
          announce={visibleCount > firstCount}
          onShowMore={handleShowMore}
        />
      ) : null}
    </div>
  )
}
