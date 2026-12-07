import type { Product } from '../data/types'

// Recherche et tri du catalogue.

export type SortKey = 'catalogue' | 'prix-croissant' | 'prix-decroissant' | 'nom'

export const SORT_OPTIONS: { value: SortKey; label: string }[] = [
  { value: 'catalogue', label: 'Ordre du catalogue' },
  { value: 'prix-croissant', label: 'Prix croissant' },
  { value: 'prix-decroissant', label: 'Prix décroissant' },
  { value: 'nom', label: 'Nom, de A à Z' },
]

export function isSortKey(value: string | null): value is SortKey {
  return SORT_OPTIONS.some((option) => option.value === value)
}

/** Minuscules sans accents : « Vélo » et « velo » deviennent identiques. */
export function normalizeText(text: string): string {
  const decomposed = text.normalize('NFD')
  const withoutAccents = decomposed.replace(/[̀-ͯ]/g, '')
  return withoutAccents.toLowerCase().trim()
}

/** Vrai si chaque mot de la recherche apparaît dans le nom, le code ou la famille. */
export function matchesQuery(product: Product, familyName: string, query: string): boolean {
  const words = normalizeText(query).split(/\s+/).filter((word) => word !== '')
  if (words.length === 0) {
    return true
  }
  const haystack = normalizeText(`${product.name} ${product.code} ${familyName}`)
  return words.every((word) => haystack.includes(word))
}

/** Prix 0 (« sur demande ») toujours en fin de liste pour les tris par prix. */
function priceForSort(product: Product, direction: 1 | -1): number {
  if (product.price > 0) {
    return product.price * direction
  }
  return Number.MAX_SAFE_INTEGER
}

export function sortProducts(products: Product[], sortKey: SortKey): Product[] {
  const copy = [...products]
  if (sortKey === 'prix-croissant') {
    copy.sort((a, b) => priceForSort(a, 1) - priceForSort(b, 1))
  }
  if (sortKey === 'prix-decroissant') {
    copy.sort((a, b) => priceForSort(a, -1) - priceForSort(b, -1))
  }
  if (sortKey === 'nom') {
    copy.sort((a, b) => a.name.localeCompare(b.name, 'fr'))
  }
  return copy
}
