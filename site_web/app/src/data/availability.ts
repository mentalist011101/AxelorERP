import type { Availability } from './types'

// Libellés de disponibilité. Partagés avec le plugin de build (métadonnées des fiches).

export const AVAILABILITY_VALUES: Availability[] = [
  'en_stock',
  'stock_faible',
  'sur_commande',
  'inconnu',
]

/** Libellé court, pour les cartes d'article. */
export const SHORT_LABELS: Record<Availability, string> = {
  en_stock: 'En stock',
  stock_faible: 'Stock limité',
  sur_commande: 'Sur commande',
  inconnu: 'À confirmer',
}

/** Libellé complet, pour la fiche article. */
export const LONG_LABELS: Record<Availability, string> = {
  en_stock: 'En stock',
  stock_faible: 'Stock limité',
  sur_commande: 'Sur commande, délai confirmé sur WhatsApp',
  inconnu: 'Disponibilité à confirmer',
}

export function isAvailability(value: unknown): value is Availability {
  return AVAILABILITY_VALUES.includes(value as Availability)
}
