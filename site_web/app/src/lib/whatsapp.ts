import type { Product } from '../data/types'
import { formatPrice } from './format'

// Construction des messages et des liens WhatsApp (https://wa.me/<numéro>?text=<message>).

/** Mention affichée sous un bouton WhatsApp désactivé (numéro absent de boutique.json). */
export const WHATSAPP_MISSING_TEXT = 'Numéro WhatsApp bientôt disponible'

export type OrderLine = {
  code: string
  name: string
  quantity: number
  unitPrice: number
  /** Article « sur commande » : signalé dans le message pour que le délai soit confirmé. */
  onOrder: boolean
}

export type OrderDetails = {
  shopName: string
  lines: OrderLine[]
  customerName: string
  district: string
}

/** Lien wa.me, ou null si le numéro n'est pas renseigné (jamais de lien cassé). */
export function buildWhatsAppLink(number: string, message: string): string | null {
  const digits = number.replace(/\D/g, '')
  if (digits === '') {
    return null
  }
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`
}

function greeting(shopName: string): string {
  return shopName === '' ? 'Bonjour,' : `Bonjour ${shopName},`
}

/** Ligne de commande d'un article du catalogue. */
export function orderLineFor(product: Product, quantity: number): OrderLine {
  return {
    code: product.code,
    name: product.name,
    quantity,
    unitPrice: product.price,
    onOrder: product.availability === 'sur_commande',
  }
}

function describeLine(line: OrderLine): string {
  const lineTotal = line.unitPrice * line.quantity
  // Une seule parenthèse : « (réf. GEM-002, sur commande) » (critique 2, m34).
  const onOrderNote = line.onOrder ? ', sur commande' : ''
  const title = `• ${line.name} (réf. ${line.code}${onOrderNote})`
  const detail = `  ${line.quantity} × ${formatPrice(line.unitPrice)} = ${formatPrice(lineTotal)}`
  return `${title}\n${detail}`
}

/** Message de commande lisible : articles, quantités, prix, total, nom et quartier. */
export function buildOrderMessage(order: OrderDetails): string {
  const parts: string[] = [`${greeting(order.shopName)} je souhaite commander :`]

  let total = 0
  const lineTexts: string[] = []
  for (const line of order.lines) {
    total += line.unitPrice * line.quantity
    lineTexts.push(describeLine(line))
  }
  parts.push(lineTexts.join('\n'))
  parts.push(`Total : ${formatPrice(total)}`)

  const contact: string[] = []
  if (order.customerName.trim() !== '') {
    contact.push(`Nom : ${order.customerName.trim()}`)
  }
  if (order.district.trim() !== '') {
    contact.push(`Quartier : ${order.district.trim()}`)
  }
  if (contact.length > 0) {
    parts.push(contact.join('\n'))
  }

  parts.push('Merci de me confirmer la disponibilité et la livraison.')
  return parts.join('\n\n')
}

/** Commande directe d'un seul article depuis sa fiche, à la quantité choisie. */
export function buildDirectOrderMessage(shopName: string, product: Product, quantity: number): string {
  return buildOrderMessage({
    shopName,
    lines: [orderLineFor(product, quantity)],
    customerName: '',
    district: '',
  })
}

/** Message de prise de contact générale (héros, pied de page). */
export function buildContactMessage(shopName: string): string {
  return `${greeting(shopName)} j’ai une question sur vos articles.`
}

/** Question sur un article introuvable (recherche sans résultat). */
export function buildProductQuestion(shopName: string, subject: string): string {
  return `${greeting(shopName)} je cherche : ${subject}. Pouvez-vous me renseigner ?`
}

/**
 * Demande de prix d'un article « Prix sur demande » (critique 6, m59) : le message pose la
 * question du prix, pour que ni le client ni la boutique n'aient à la reformuler.
 */
export function buildPriceRequest(shopName: string, product: Product): string {
  const article = `${product.name} (réf. ${product.code})`
  return `${greeting(shopName)} quel est le prix de : ${article} ? Merci.`
}

/**
 * Demande de prix revendeur ou en lot (RETOURS.md, 2026-12-10, idée Alibaba) : DLEC vend aussi
 * aux revendeurs. Le message cite l'article et son code, et se termine par la quantité
 * envisagée, laissée à compléter : le curseur de WhatsApp est déjà au bon endroit.
 */
export function buildResellerRequest(shopName: string, product: Product): string {
  const lines = [
    `${greeting(shopName)} je suis revendeur.`,
    `Article : ${product.name} (réf. ${product.code})`,
    'Pouvez-vous m’indiquer votre prix revendeur ou en lot ?',
    'Quantité envisagée : ',
  ]
  return lines.join('\n')
}
