import { catalogue, productIllustration, productObjectType, productPhoto, shop } from '../data/catalogue'
import type { ObjectType } from '../data/object-types'
import type { Product, ResponsiveImage } from '../data/types'
import { displayName } from '../lib/format'

// Choix des articles de l'accueil « boutique » (refonte de décembre 2026), toujours tirés du
// catalogue réel : le catalogue changera, donc rien n'est écrit pour un code d'article précis.
// Les phrases d'accroche dépendent du type d'objet reconnu dans le nom ; elles ne promettent
// ni délai, ni remise, ni avis client que DLEC n'a pas donnés.

export type ProductImage = { image: ResponsiveImage; isIllustrative: boolean }

/** Photo de l'article, sinon photo d'illustration de son type d'objet, sinon rien. */
export function productImage(product: Product): ProductImage | null {
  const own = productPhoto(product)
  if (own !== null) {
    return { image: own, isIllustrative: false }
  }
  const illustration = productIllustration(product)
  if (illustration !== null) {
    return { image: illustration, isIllustrative: true }
  }
  return null
}

function isAvailableNow(product: Product): boolean {
  return product.availability === 'en_stock' || product.availability === 'stock_faible'
}

function hasPrice(product: Product): boolean {
  return product.price > 0
}

const CITY = shop.city === '' ? 'ville' : shop.city

type Pitch = { title: string; sub: (name: string) => string }

/** Accroches par type d'objet, dans l'ordre où le carrousel les préfère. */
const PITCHES: Partial<Record<ObjectType, Pitch>> = {
  refrigerateur: { title: 'Gardez tout au frais.', sub: (name) => `${name}, neuf, livré chez vous à ${CITY}.` },
  televiseur: { title: 'Le match en grand.', sub: (name) => `${name}, neuf, pour le salon.` },
  velo: {
    title: shop.city === '' ? 'En selle.' : `En selle dans ${shop.city}.`,
    sub: (name) => `${name}, neuf, pour aller au travail ou se promener.`,
  },
  poussette: { title: 'Les sorties de bébé, en douceur.', sub: (name) => `${name}, neuve, prête pour les balades.` },
  cuisiniere: { title: 'La cuisine de tous les jours.', sub: (name) => `${name}, neuve, pour toute la famille.` },
  'machine-a-laver': { title: 'La lessive sans y penser.', sub: (name) => `${name}, neuve, livrée chez vous.` },
  climatiseur: { title: 'Du frais à la maison.', sub: (name) => `${name}, neuf, pour les journées chaudes.` },
  enceinte: { title: 'La musique partout.', sub: (name) => `${name}, neuve, à emporter partout.` },
}

const PITCH_ORDER = Object.keys(PITCHES) as ObjectType[]

export type HeroSlide = { product: Product; title: string; sub: string; image: ProductImage }

/** Au plus 4 articles phares avec photo et prix, un par type d'objet, en stock d'abord. */
export function heroSlides(limit = 4): HeroSlide[] {
  const slides: HeroSlide[] = []
  const usedTypes = new Set<ObjectType>()
  const candidates = catalogue.products
    .filter((product) => hasPrice(product) && productImage(product) !== null)
    .sort((a, b) => Number(isAvailableNow(b)) - Number(isAvailableNow(a)))

  for (const type of PITCH_ORDER) {
    const product = candidates.find((item) => productObjectType(item) === type)
    const pitch = PITCHES[type]
    const image = product === undefined ? null : productImage(product)
    if (product !== undefined && pitch !== undefined && image !== null && !usedTypes.has(type)) {
      usedTypes.add(type)
      slides.push({ product, title: pitch.title, sub: pitch.sub(displayName(product.name)), image })
    }
    if (slides.length === limit) {
      return slides
    }
  }
  // Pas assez d'articles reconnus : les plus chers avec photo complètent, avec leur nom pour titre.
  const rest = candidates
    .filter((product) => !slides.some((slide) => slide.product.code === product.code))
    .sort((a, b) => b.price - a.price)
  for (const product of rest) {
    const image = productImage(product)
    if (slides.length < limit && image !== null) {
      slides.push({ product, title: displayName(product.name), sub: 'Article neuf.', image })
    }
  }
  return slides
}

/** Mention au-dessus du titre d'un article phare. */
export function availabilityKicker(product: Product): string {
  if (isAvailableNow(product)) {
    return shop.city === '' ? 'En stock' : `En stock à ${shop.city}`
  }
  if (product.availability === 'sur_commande') {
    return 'Sur commande'
  }
  return 'Article neuf'
}

/** Seuil des « petits prix » de l'accueil. */
export const SMALL_PRICE_LIMIT = 20000

export function smallPriceProducts(): Product[] {
  return catalogue.products
    .filter((product) => hasPrice(product) && product.price < SMALL_PRICE_LIMIT)
    .sort((a, b) => a.price - b.price)
}

const KITCHEN_TYPES: ObjectType[] = ['refrigerateur', 'cuisiniere', 'marmite', 'assiettes', 'verres']

/** Lot cuisine : un article par type de cuisine, avec photo et prix ; masqué sous 2 articles. */
export function kitchenBundle(): Product[] {
  const bundle: Product[] = []
  for (const type of KITCHEN_TYPES) {
    const product = catalogue.products.find(
      (item) => productObjectType(item) === type && hasPrice(item) && productImage(item) !== null,
    )
    if (product !== undefined && bundle.length < 4) {
      bundle.push(product)
    }
  }
  return bundle.length >= 2 ? bundle : []
}

/** Article du projecteur : le téléviseur s'il existe, sinon l'article en stock le plus cher avec photo. */
export function spotlightProduct(): Product | null {
  const withImage = catalogue.products.filter((item) => hasPrice(item) && productImage(item) !== null)
  const tv = withImage.find((item) => productObjectType(item) === 'televiseur' && isAvailableNow(item))
  if (tv !== undefined) {
    return tv
  }
  const inStock = withImage.filter(isAvailableNow).sort((a, b) => b.price - a.price)
  return inStock[0] ?? null
}

/** « Toute la boutique » : les articles les plus chers d'abord, 8 au plus. */
export function shopWindowProducts(limit = 8): Product[] {
  return catalogue.products
    .slice()
    .sort((a, b) => b.price - a.price)
    .slice(0, limit)
}

/** Prix le plus bas d'une famille (articles à prix connu), ou null. */
export function familyMinPrice(familyCode: string): number | null {
  let min: number | null = null
  for (const product of catalogue.products) {
    if (product.category === familyCode && hasPrice(product) && (min === null || product.price < min)) {
      min = product.price
    }
  }
  return min
}

export function familyCount(familyCode: string): number {
  return catalogue.products.filter((product) => product.category === familyCode).length
}
