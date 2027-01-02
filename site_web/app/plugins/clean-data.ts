// Lecture et nettoyage des données au build (Node).
// Liste blanche stricte : seuls les champs publics passent dans le site.
// Un champ interdit (prix d'achat, coût, marge, quantité, fournisseur) est ignoré
// et signalé dans la console de build.

import fs from 'node:fs'
import path from 'node:path'
import { isAvailability } from '../src/data/availability'
import type { Catalogue, Category, Highlight, Product, Shop } from '../src/data/types'
import { productSlug } from '../src/lib/slug'

const FORBIDDEN_WORDS = ['purchase', 'cost', 'margin', 'markup', 'supplier', 'qty', 'quantity']

type RawRecord = Record<string, unknown>

function isRecord(value: unknown): value is RawRecord {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

/** Texte nettoyé : chaîne sans espaces superflus, ou chaîne vide. */
function asText(value: unknown): string {
  if (typeof value !== 'string') {
    return ''
  }
  return value.replace(/\s+/g, ' ').trim()
}

/** Les descriptions Axelor sont en HTML : on n'en garde que le texte. */
function htmlToText(value: unknown): string {
  if (typeof value !== 'string') {
    return ''
  }
  const withoutTags = value.replace(/<[^>]*>/g, ' ')
  const decoded = withoutTags
    .replace(/&nbsp;/g, ' ')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, '&')
  return asText(decoded)
}

function warnForbiddenKeys(raw: RawRecord): void {
  for (const key of Object.keys(raw)) {
    const lowerKey = key.toLowerCase()
    const forbidden = FORBIDDEN_WORDS.some((word) => lowerKey.includes(word))
    if (forbidden) {
      console.warn(`[dlec] Champ interdit ignoré dans le catalogue : ${key}`)
    }
  }
}

function cleanProduct(raw: unknown): Omit<Product, 'slug'> | null {
  if (!isRecord(raw)) {
    return null
  }
  warnForbiddenKeys(raw)
  const code = asText(raw.code)
  const name = asText(raw.name)
  if (code === '' || name === '') {
    return null
  }
  const price = typeof raw.price === 'number' && raw.price > 0 ? Math.round(raw.price) : 0
  const availability = isAvailability(raw.availability) ? raw.availability : 'inconnu'
  const description = htmlToText(raw.description)
  return {
    code,
    name,
    category: asText(raw.category),
    price,
    availability,
    description: description === '' ? null : description,
  }
}

function cleanCategory(raw: unknown): Category | null {
  if (!isRecord(raw)) {
    return null
  }
  const code = asText(raw.code)
  const name = asText(raw.name)
  if (code === '' || name === '') {
    return null
  }
  return { code, name }
}

/** Ajoute le segment d'URL ; deux codes qui donnent le même segment sont départagés. */
function withSlugs(products: Omit<Product, 'slug'>[]): Product[] {
  const used = new Set<string>()
  const result: Product[] = []
  for (const product of products) {
    let slug = productSlug(product.code) || 'article'
    let suffix = 2
    while (used.has(slug)) {
      slug = `${productSlug(product.code)}-${suffix}`
      suffix += 1
    }
    used.add(slug)
    result.push({ ...product, slug })
  }
  return result
}

export function cleanCatalogue(raw: unknown): Catalogue {
  const record = isRecord(raw) ? raw : {}
  const rawProducts = Array.isArray(record.products) ? record.products : []
  const rawCategories = Array.isArray(record.categories) ? record.categories : []

  const products: Omit<Product, 'slug'>[] = []
  for (const item of rawProducts) {
    const product = cleanProduct(item)
    if (product !== null) {
      products.push(product)
    }
  }

  const categories: Category[] = []
  for (const item of rawCategories) {
    const category = cleanCategory(item)
    if (category !== null) {
      categories.push(category)
    }
  }

  return {
    generatedAt: asText(record.generated_at),
    source: asText(record.source),
    categories,
    products: withSlugs(products),
  }
}

/** N'accepte que les liens https:// (jamais javascript: ni lien relatif). */
function asHttpsUrl(value: unknown): string {
  const text = asText(value)
  return text.startsWith('https://') ? text : ''
}

/** Bandeau de mise en avant : { texte, article, famille } ; tout vide si absent. */
function cleanHighlight(raw: unknown): Highlight {
  const record = isRecord(raw) ? raw : {}
  return {
    text: asText(record.texte),
    productCode: asText(record.article),
    familyCode: asText(record.famille),
  }
}

export function cleanShop(raw: unknown): Shop {
  const record = isRecord(raw) ? raw : {}
  const whatsappDigits = asText(record.whatsapp_numero_international).replace(/\D/g, '')
  return {
    name: asText(record.nom),
    legalName: asText(record.raison_sociale),
    slogan: asText(record.slogan),
    city: asText(record.ville),
    address: asText(record.adresse),
    whatsappNumber: whatsappDigits,
    phoneDisplay: asText(record.telephone_affiche),
    tiktokUrl: asHttpsUrl(record.tiktok_url),
    facebookUrl: asHttpsUrl(record.facebook_url),
    delivery: asText(record.livraison),
    openingHours: asText(record.horaires),
    deliveryDelay: asText(record.delai_livraison_yaounde),
    highlight: cleanHighlight(record.mise_en_avant),
  }
}

/** Liste brute « tiktok_videos » de boutique.json (vérifiée ensuite par plugins/tiktok.ts). */
export function rawTikTokVideos(raw: unknown): unknown {
  const record = isRecord(raw) ? raw : {}
  return record.tiktok_videos
}

export function readJson(file: string): unknown {
  const text = fs.readFileSync(file, 'utf-8')
  return JSON.parse(text) as unknown
}

/** catalogue.json (réel) s'il existe, sinon catalogue.sample.json. */
export function pickCatalogueFile(dataDir: string): string {
  const realFile = path.join(dataDir, 'catalogue.json')
  if (fs.existsSync(realFile)) {
    return realFile
  }
  return path.join(dataDir, 'catalogue.sample.json')
}
