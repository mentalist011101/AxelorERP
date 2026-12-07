// Accès au catalogue dans le site. Les données sont figées au build (module virtuel).
import { catalogue, photoCodes, shop } from 'virtual:dlec-data'
import type { Product } from './types'

export { catalogue, shop }

export type Family = {
  code: string
  name: string
  count: number
}

/** Famille de repli pour un article dont la famille n'est pas déclarée. */
const OTHER_FAMILY_NAME = 'Autres articles'

const photoSet = new Set(photoCodes)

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

/** Vrai si un numéro WhatsApp est renseigné dans boutique.json. */
export function hasWhatsApp(): boolean {
  return shop.whatsappNumber !== ''
}

export function hasPrice(product: Product): boolean {
  return product.price > 0
}

/** Adresse de la photo si public/produits/<code>.webp existe, sinon null. */
export function productPhotoUrl(product: Product): string | null {
  if (!photoSet.has(product.code)) {
    return null
  }
  return `${import.meta.env.BASE_URL}produits/${encodeURIComponent(product.code)}.webp`
}

/** Autres articles de la même famille (4 au plus). */
export function relatedProducts(product: Product): Product[] {
  const sameFamily = catalogue.products.filter(
    (item) => item.category === product.category && item.code !== product.code,
  )
  return sameFamily.slice(0, 4)
}

/**
 * Sélection de l'accueil : un article par famille à tour de rôle,
 * pour montrer la variété du catalogue (aucune donnée de ventes n'est disponible).
 */
export function featuredProducts(limit: number): Product[] {
  const queues = families.map((family) =>
    catalogue.products.filter((product) => product.category === family.code),
  )
  const selection: Product[] = []
  let round = 0
  while (selection.length < limit && selection.length < catalogue.products.length) {
    for (const queue of queues) {
      const product = queue[round]
      if (product !== undefined && selection.length < limit) {
        selection.push(product)
      }
    }
    round += 1
  }
  return selection
}
