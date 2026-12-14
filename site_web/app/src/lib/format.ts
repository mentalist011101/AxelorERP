// Formatage des prix et des noms : « 85 000 FCFA », toujours sur une seule ligne.

const NO_BREAK_SPACE = '\u00a0'

const numberFormat = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 0 })

/** Formate un prix entier en FCFA (espace insécable avant la devise). */
export function formatPrice(amount: number): string {
  const digits = numberFormat.format(amount)
  return digits + NO_BREAK_SPACE + 'FCFA'
}

/** Montant seul, sans la devise (« 85 000 »), pour les cartes qui écrivent FCFA en petit. */
export function formatAmount(amount: number): string {
  return numberFormat.format(amount)
}

/** « 1 article », « 3 articles ». */
export function formatCount(count: number, singular: string, plural: string): string {
  const word = count > 1 ? plural : singular
  return `${count}${NO_BREAK_SPACE}${word}`
}

/**
 * Nom d'article à l'affichage : espace insécable après un nombre,
 * pour que l'unité ne parte jamais seule à la ligne (« 200 L », « 43 pouces », « 6 assiettes »).
 */
export function displayName(name: string): string {
  return name.replace(/(\d) /g, '$1' + NO_BREAK_SPACE)
}
