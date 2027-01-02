// Sauvegarde du panier dans le navigateur (localStorage).
// On ne garde que le code et la quantité : le nom et le prix sont relus dans le
// catalogue au chargement, pour ne jamais afficher un prix périmé.

export type StoredLine = {
  code: string
  quantity: number
}

export type StoredCart = {
  lines: StoredLine[]
  customerName: string
  district: string
}

const STORAGE_KEY = 'dlec-panier-v1'
export const MAX_QUANTITY = 99

export const EMPTY_CART: StoredCart = { lines: [], customerName: '', district: '' }

function clampQuantity(value: unknown): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return 0
  }
  const rounded = Math.round(value)
  return Math.min(Math.max(rounded, 0), MAX_QUANTITY)
}

function readLines(value: unknown, isKnownCode: (code: string) => boolean): StoredLine[] {
  if (!Array.isArray(value)) {
    return []
  }
  const lines: StoredLine[] = []
  for (const item of value as unknown[]) {
    if (typeof item !== 'object' || item === null) {
      continue
    }
    const record = item as Record<string, unknown>
    const code = typeof record.code === 'string' ? record.code : ''
    const quantity = clampQuantity(record.quantity)
    if (quantity > 0 && isKnownCode(code)) {
      lines.push({ code, quantity })
    }
  }
  return lines
}

function readText(value: unknown): string {
  return typeof value === 'string' ? value : ''
}

/** Relit le panier ; tout contenu invalide ou article disparu du catalogue est ignoré. */
export function loadCart(isKnownCode: (code: string) => boolean): StoredCart {
  try {
    const text = window.localStorage.getItem(STORAGE_KEY)
    if (text === null) {
      return EMPTY_CART
    }
    const parsed = JSON.parse(text) as Record<string, unknown>
    return {
      lines: readLines(parsed.lines, isKnownCode),
      customerName: readText(parsed.customerName),
      district: readText(parsed.district),
    }
  } catch {
    return EMPTY_CART
  }
}

export function saveCart(cart: StoredCart): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(cart))
  } catch {
    // Stockage indisponible (navigation privée, quota) : le panier reste en mémoire.
  }
}

export function clampToRange(quantity: number): number {
  return Math.min(Math.max(Math.round(quantity), 1), MAX_QUANTITY)
}
