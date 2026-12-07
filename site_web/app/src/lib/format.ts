// Formatage des prix : « 85 000 FCFA », toujours sur une seule ligne.

const NO_BREAK_SPACE = ' '

const numberFormat = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 0 })

/** Formate un prix entier en FCFA (espace insécable avant la devise). */
export function formatPrice(amount: number): string {
  const digits = numberFormat.format(amount)
  return digits + NO_BREAK_SPACE + 'FCFA'
}

/** « 1 article », « 3 articles ». */
export function formatCount(count: number, singular: string, plural: string): string {
  const word = count > 1 ? plural : singular
  return `${count} ${word}`
}
