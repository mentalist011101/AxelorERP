import type { Product } from '../data/types'

// Recherche et tri du catalogue.
// La recherche ignore accents et majuscules, connaît quelques synonymes courants
// (« frigo » trouve « Réfrigérateur ») et tolère une faute de frappe dans les mots longs.

export type SortKey = 'catalogue' | 'prix-croissant' | 'prix-decroissant' | 'nom'

export const SORT_OPTIONS: { value: SortKey; label: string }[] = [
  { value: 'catalogue', label: 'Ordre du catalogue' },
  { value: 'prix-croissant', label: 'Prix croissant' },
  { value: 'prix-decroissant', label: 'Prix décroissant' },
  { value: 'nom', label: 'Nom, de A à Z' },
]

/**
 * Synonymes : mot tapé par le client → mot employé dans le catalogue.
 * Écrits sans accents et en minuscules. À compléter avec les mots des clients.
 */
const SYNONYMS: Record<string, string[]> = {
  frigo: ['refrigerateur'],
  frigidaire: ['refrigerateur'],
  congelateur: ['refrigerateur'],
  tele: ['televiseur'],
  tv: ['televiseur'],
  television: ['televiseur'],
  ecran: ['televiseur'],
  gaziniere: ['cuisiniere'],
  four: ['cuisiniere'],
  bicyclette: ['velo'],
  vtt: ['velo'],
  baffle: ['enceinte'],
  'haut-parleur': ['enceinte'],
  hautparleur: ['enceinte'],
  casserole: ['marmite'],
  cocotte: ['marmite'],
  assiete: ['assiette'],
  landau: ['poussette'],
  bebe: ['bebe', 'poussette'],
}

/**
 * Longueur minimale d'un mot pour tolérer une faute de frappe (« refrigirateur »).
 * En dessous, deux vrais mots diffèrent souvent d'une seule lettre (« chaise » et « chaîne »).
 */
const TYPO_MIN_LENGTH = 7

export function isSortKey(value: string | null): value is SortKey {
  return SORT_OPTIONS.some((option) => option.value === value)
}

/** Minuscules sans accents : « Vélo » et « velo » deviennent identiques. */
export function normalizeText(text: string): string {
  const decomposed = text.normalize('NFD')
  const withoutAccents = decomposed.replace(/[̀-ͯ]/g, '')
  return withoutAccents.toLowerCase().trim()
}

function splitWords(text: string): string[] {
  const pieces = text.split(/\s+/)
  return pieces.filter((piece) => piece !== '')
}

/** Distance d'édition (Levenshtein) : nombre de lettres à changer, ajouter ou retirer. */
function editDistance(first: string, second: string): number {
  let previousRow: number[] = []
  for (let column = 0; column <= second.length; column += 1) {
    previousRow.push(column)
  }
  for (let row = 1; row <= first.length; row += 1) {
    const currentRow: number[] = [row]
    for (let column = 1; column <= second.length; column += 1) {
      const sameLetter = first[row - 1] === second[column - 1]
      const replaceCost = (previousRow[column - 1] ?? 0) + (sameLetter ? 0 : 1)
      const deleteCost = (previousRow[column] ?? 0) + 1
      const insertCost = (currentRow[column - 1] ?? 0) + 1
      currentRow.push(Math.min(replaceCost, deleteCost, insertCost))
    }
    previousRow = currentRow
  }
  return previousRow[second.length] ?? 0
}

/**
 * Vrai si un mot du texte ressemble au mot tapé à une faute près :
 * comparé au mot entier, ou à son début (le client n'a pas fini de taper).
 */
function isCloseEnough(typedWord: string, textWord: string): boolean {
  const start = textWord.slice(0, typedWord.length)
  if (editDistance(typedWord, start) <= 1) {
    return true
  }
  return editDistance(typedWord, textWord) <= 1
}

/** Vrai si le mot tapé (ou l'un de ses synonymes) apparaît dans le texte. */
function wordMatches(typedWord: string, haystack: string, haystackWords: string[]): boolean {
  const synonyms = SYNONYMS[typedWord] ?? []
  const candidates = [typedWord, ...synonyms]
  for (const candidate of candidates) {
    if (haystack.includes(candidate)) {
      return true
    }
  }
  if (typedWord.length < TYPO_MIN_LENGTH) {
    return false
  }
  // Pas de tolérance sur un mot qui contient un chiffre : « vel-001 » ne doit pas
  // trouver « VEL-002 », ni « 200 l » trouver « 300 L » (critique 2, m33).
  if (/\d/.test(typedWord)) {
    return false
  }
  for (const textWord of haystackWords) {
    if (isCloseEnough(typedWord, textWord)) {
      return true
    }
  }
  return false
}

/** Vrai si chaque mot de la recherche apparaît dans le nom, le code ou la famille. */
export function matchesQuery(product: Product, familyName: string, query: string): boolean {
  const typedWords = splitWords(normalizeText(query))
  if (typedWords.length === 0) {
    return true
  }
  const haystack = normalizeText(`${product.name} ${product.code} ${familyName}`)
  const haystackWords = splitWords(haystack)
  return typedWords.every((word) => wordMatches(word, haystack, haystackWords))
}

/**
 * Article dont le code est exactement la recherche (« vel-001 », « GEM-002 »), ou undefined.
 * Un client qui recopie une référence reçue sur WhatsApp attend cet article seul.
 */
export function findExactCode(products: Product[], query: string): Product | undefined {
  const typedCode = normalizeText(query)
  if (typedCode === '') {
    return undefined
  }
  return products.find((product) => normalizeText(product.code) === typedCode)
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
