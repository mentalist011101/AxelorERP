// Accès au catalogue dans le site. Les données sont figées au build (module virtuel).
import { catalogue, media, shop } from 'virtual:dlec-data'
import { resolveFamilyKey } from './family-key'
import { detectObjectType, type ObjectType } from './object-types'
import type { Product, ResponsiveImage } from './types'

export { catalogue, media, shop }

export type Family = {
  code: string
  name: string
  count: number
}

/** Famille de repli pour un article dont la famille n'est pas déclarée. */
const OTHER_FAMILY_NAME = 'Autres articles'


function countByCategory(products: Product[]): Map<string, number> {
  const counts = new Map<string, number>()
  for (const product of products) {
    const previous = counts.get(product.category) ?? 0
    counts.set(product.category, previous + 1)
  }
  return counts
}

/**
 * Familles qui ont au moins un article, dans l'ordre du catalogue.
 * Les articles sans famille connue sont regroupés à la fin.
 */
function buildFamilies(): Family[] {
  const counts = countByCategory(catalogue.products)
  const families: Family[] = []
  const knownCodes = new Set<string>()

  for (const category of catalogue.categories) {
    knownCodes.add(category.code)
    const count = counts.get(category.code) ?? 0
    if (count > 0) {
      families.push({ code: category.code, name: category.name, count })
    }
  }

  for (const [code, count] of counts) {
    if (!knownCodes.has(code)) {
      families.push({ code, name: OTHER_FAMILY_NAME, count })
    }
  }
  return families
}

export const families: Family[] = buildFamilies()

export function familyName(code: string): string {
  const family = families.find((item) => item.code === code)
  return family === undefined ? OTHER_FAMILY_NAME : family.name
}

export function findFamily(code: string | null): Family | undefined {
  if (code === null) {
    return undefined
  }
  return families.find((family) => family.code === code)
}

export function findProductBySlug(slug: string): Product | undefined {
  return catalogue.products.find((product) => product.slug === slug)
}

export function findProductByCode(code: string): Product | undefined {
  return catalogue.products.find((product) => product.code === code)
}

/**
 * Type d'objet dessiné pour l'article (data/object-types.ts), ou null s'il n'a pas de dessin
 * précis. La famille compte : un type n'est accepté que dans la sienne (critique 3, M9).
 */
export function productObjectType(product: Product): ObjectType | null {
  const familyKey = resolveFamilyKey(product.category, familyName(product.category))
  return detectObjectType(product.name, familyKey)
}

/** Vrai si un numéro WhatsApp est renseigné dans boutique.json. */
export function hasWhatsApp(): boolean {
  return shop.whatsappNumber !== ''
}

export function hasPrice(product: Product): boolean {
  return product.price > 0
}

/** Photo de l'article si public/produits/<code>.webp existait au build, sinon null. */
export function productPhoto(product: Product): ResponsiveImage | null {
  return media.products[product.code] ?? null
}

/**
 * Photo d'illustration du type d'objet de l'article (public/illustrations/<type>.webp), ou
 * null. Elle ne remplace jamais une vraie photo de l'article et s'affiche toujours avec la
 * mention « Photo d'illustration ».
 */
export function productIllustration(product: Product): ResponsiveImage | null {
  const objectType = productObjectType(product)
  if (objectType === null) {
    return null
  }
  return media.illustrations[objectType] ?? null
}

/**
 * Photo d'illustration d'une famille : celle du premier de ses articles qui en a une, ou null.
 * Sert aux tuiles de l'accueil quand DLEC n'a pas fourni de photo de famille.
 */
export function familyIllustration(familyCode: string): ResponsiveImage | null {
  for (const product of catalogue.products) {
    if (product.category !== familyCode) {
      continue
    }
    const illustration = productIllustration(product)
    if (illustration !== null) {
      return illustration
    }
  }
  return null
}

/**
 * Photo d'une famille (public/familles/<CODE>.webp), cherchée par son code, puis par la
 * famille reconnue (VEL, GEM…) si le vrai catalogue utilise un autre code ; null sinon.
 */
export function familyPhoto(familyCode: string): ResponsiveImage | null {
  const byCode = media.families[familyCode]
  if (byCode !== undefined) {
    return byCode
  }
  const familyKey = resolveFamilyKey(familyCode, familyName(familyCode))
  if (familyKey === null) {
    return null
  }
  return media.families[familyKey] ?? null
}

/** Autres articles de la même famille (4 au plus). */
export function relatedProducts(product: Product): Product[] {
  const sameFamily = catalogue.products.filter(
    (item) => item.category === product.category && item.code !== product.code,
  )
  return sameFamily.slice(0, 4)
}

/** Vrai si l'article a une photo ou un dessin précis : il se lit d'un coup d'œil. */
export function hasPreciseVisual(product: Product): boolean {
  if (productPhoto(product) !== null) {
    return true
  }
  return productObjectType(product) !== null
}

/** Vrai si la famille est l'une des six familles reconnues de DLEC (data/family-key.ts). */
function isKnownFamily(family: Family): boolean {
  const key = resolveFamilyKey(family.code, family.name)
  return key !== null
}

/** Articles d'une famille, avec ou sans visuel précis selon `precise` (ordre du catalogue gardé). */
function familyQueue(familyCode: string, precise: boolean): Product[] {
  const queue: Product[] = []
  for (const product of catalogue.products) {
    const isInFamily = product.category === familyCode
    if (isInFamily && hasPreciseVisual(product) === precise) {
      queue.push(product)
    }
  }
  return queue
}

/** Prend un article de chaque file à tour de rôle, jusqu'à `limit` articles. */
function takeInTurns(queues: Product[][], limit: number): Product[] {
  const selection: Product[] = []
  let round = 0
  let hasMore = true
  while (selection.length < limit && hasMore) {
    hasMore = false
    for (const queue of queues) {
      const product = queue[round]
      if (product !== undefined && selection.length < limit) {
        selection.push(product)
        hasMore = true
      }
    }
    round += 1
  }
  return selection
}

/**
 * Sélection de l'accueil : un article par famille à tour de rôle, pour montrer la variété
 * du catalogue (aucune donnée de ventes n'est disponible). La vitrine ne montre que les
 * familles reconnues, et d'abord les articles avec photo ou dessin précis ; les autres ne
 * complètent la sélection que s'il en manque (critique 2, m37 ; critique 4, m51).
 */
export function featuredProducts(limit: number): Product[] {
  // Étape 1 : seules les six familles de DLEC, jamais « Autres articles ».
  const knownFamilies = families.filter(isKnownFamily)
  // Étape 2 : les articles qui se lisent d'un coup d'œil, à tour de rôle par famille.
  const preciseQueues = knownFamilies.map((family) => familyQueue(family.code, true))
  const selection = takeInTurns(preciseQueues, limit)
  // Étape 3 : s'il en manque, on complète avec les articles au motif de leur famille.
  const missingCount = limit - selection.length
  if (missingCount > 0) {
    const otherQueues = knownFamilies.map((family) => familyQueue(family.code, false))
    const complement = takeInTurns(otherQueues, missingCount)
    selection.push(...complement)
  }
  return selection
}
