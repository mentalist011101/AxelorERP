// Balises <head> de chaque page (titre, description, Open Graph pour l'aperçu WhatsApp).
// Utilisées pour index.html et pour les copies générées au build (catalogue, fiches).

import { LONG_LABELS } from '../src/data/availability'
import type { Catalogue, Product, Shop } from '../src/data/types'
import { formatPrice } from '../src/lib/format'

export type PageMeta = {
  title: string
  description: string
  /** Chemin relatif à la base, sans « / » initial : '' pour l'accueil, 'catalogue'… */
  path: string
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
}

function shopName(shop: Shop): string {
  return shop.name === '' ? 'DLEC' : shop.name
}

/** Familles réellement présentes, en minuscules : « vélos et pièces, vaisselle… ». */
function familyList(catalogue: Catalogue): string {
  const usedCodes = new Set(catalogue.products.map((product) => product.category))
  const names: string[] = []
  for (const category of catalogue.categories) {
    if (usedCodes.has(category.code)) {
      names.push(category.name.toLowerCase())
    }
  }
  return names.join(', ')
}

export function homeMeta(shop: Shop, catalogue: Catalogue): PageMeta {
  const name = shopName(shop)
  const place = shop.city === '' ? '' : ` à ${shop.city}`
  const families = familyList(catalogue)
  const offer = families === '' ? 'Articles neufs' : `Articles neufs : ${families}`
  return {
    title: `${name} | Articles neufs${place}, commande sur WhatsApp`,
    description: `${offer}. Commandez sur WhatsApp, payez à la livraison ou par Mobile Money.`,
    path: '',
  }
}

export function catalogueMeta(shop: Shop, catalogue: Catalogue): PageMeta {
  const count = catalogue.products.length
  return {
    title: `Catalogue | ${shopName(shop)}`,
    description: `Les ${count} articles neufs de ${shopName(shop)}, avec prix en FCFA et disponibilité. Commande sur WhatsApp.`,
    path: 'catalogue',
  }
}

export function productMeta(shop: Shop, catalogue: Catalogue, product: Product): PageMeta {
  const category = catalogue.categories.find((item) => item.code === product.category)
  const familyText = category === undefined ? '' : ` (${category.name})`
  const priceText = product.price > 0 ? formatPrice(product.price) : 'Prix sur demande'
  const availabilityText = LONG_LABELS[product.availability]
  return {
    title: `${product.name} | ${shopName(shop)}`,
    description: `${product.name}${familyText} : ${priceText}. ${availabilityText}. Commandez sur WhatsApp.`,
    path: `article/${product.slug}`,
  }
}

/** Génère le bloc de balises ; og:image et og:url exigent l'adresse absolue du site. */
export function renderMetaTags(meta: PageMeta, shop: Shop, siteUrl: string): string {
  const lines = [
    `<title>${escapeHtml(meta.title)}</title>`,
    `<meta name="description" content="${escapeHtml(meta.description)}" />`,
    `<meta property="og:type" content="website" />`,
    `<meta property="og:locale" content="fr_FR" />`,
    `<meta property="og:site_name" content="${escapeHtml(shopName(shop))}" />`,
    `<meta property="og:title" content="${escapeHtml(meta.title)}" />`,
    `<meta property="og:description" content="${escapeHtml(meta.description)}" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
  ]
  if (siteUrl !== '') {
    const pageUrl = siteUrl + meta.path
    lines.push(`<link rel="canonical" href="${escapeHtml(pageUrl)}" />`)
    lines.push(`<meta property="og:url" content="${escapeHtml(pageUrl)}" />`)
    lines.push(`<meta property="og:image" content="${escapeHtml(siteUrl)}og-image.png" />`)
    lines.push(`<meta property="og:image:width" content="1200" />`)
    lines.push(`<meta property="og:image:height" content="630" />`)
    lines.push(`<meta property="og:image:alt" content="${escapeHtml(shopName(shop))}" />`)
  }
  return lines.join('\n    ')
}
