import { formatPrice } from './format'

// Construction des messages et des liens WhatsApp (https://wa.me/<numéro>?text=<message>).

export type OrderLine = {
  code: string
  name: string
  quantity: number
  unitPrice: number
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

function describeLine(line: OrderLine): string {
  const lineTotal = line.unitPrice * line.quantity
  const title = `• ${line.name} (réf. ${line.code})`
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

/** Message de prise de contact générale (héros, pied de page). */
export function buildContactMessage(shopName: string): string {
  return `${greeting(shopName)} j'ai une question sur vos articles.`
}

/** Question sur un article précis (prix sur demande, recherche sans résultat). */
export function buildProductQuestion(shopName: string, subject: string): string {
  return `${greeting(shopName)} je cherche : ${subject}. Pouvez-vous me renseigner ?`
}
