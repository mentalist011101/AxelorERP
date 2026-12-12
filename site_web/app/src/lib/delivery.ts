import { shop } from '../data/catalogue'
import type { Product } from '../data/types'

// Délai de livraison affiché sur les cartes et la fiche (RETOURS.md, 2026-12-10, idée Amazon :
// la carte répond tout de suite aux questions d'achat). Il vient de boutique.json
// (« delai_livraison_yaounde », par exemple « 24 à 48 h ») ; vide, rien ne s'affiche.

/**
 * Phrase de livraison de l'article, ou null si le délai n'est pas renseigné.
 * Un article sur commande (ou de disponibilité inconnue) n'est pas en boutique : on ne lui
 * promet aucun délai, on dit qu'il sera confirmé.
 */
export function deliveryPromise(product: Product): string | null {
  const delay = shop.deliveryDelay
  if (delay === '') {
    return null
  }
  const isInShop = product.availability === 'en_stock' || product.availability === 'stock_faible'
  if (isInShop) {
    return `Livré à Yaoundé sous ${delay}`
  }
  return 'Délai de livraison confirmé sur WhatsApp'
}
