import { normalizeText } from '../lib/search'

// Reconnaissance des six familles de DLEC, par leur code dans Axelor, sinon par leur nom
// (le catalogue réel peut utiliser d'autres codes). Une famille non reconnue reçoit un
// motif neutre (bandes d'adhésif) : jamais les objets d'une autre famille.

export type FamilyKey = 'VEL' | 'GEM' | 'ELE' | 'VAI' | 'MEU' | 'BEB'

const KNOWN_CODES: FamilyKey[] = ['VEL', 'GEM', 'ELE', 'VAI', 'MEU', 'BEB']

/** Débuts de nom de famille reconnus (sans accents, en minuscules). */
const NAME_PREFIXES: { prefix: string; key: FamilyKey }[] = [
  { prefix: 'velo', key: 'VEL' },
  { prefix: 'gros electromenager', key: 'GEM' },
  { prefix: 'electronique', key: 'ELE' },
  { prefix: 'vaisselle', key: 'VAI' },
  { prefix: 'meuble', key: 'MEU' },
  { prefix: 'bebe', key: 'BEB' },
  { prefix: 'puericulture', key: 'BEB' },
]

function isKnownCode(code: string): code is FamilyKey {
  return KNOWN_CODES.includes(code as FamilyKey)
}

/** Famille reconnue d'après son code, puis d'après son nom ; null si inconnue. */
export function resolveFamilyKey(code: string, name: string): FamilyKey | null {
  if (isKnownCode(code)) {
    return code
  }
  const normalizedName = normalizeText(name)
  for (const rule of NAME_PREFIXES) {
    if (normalizedName.startsWith(rule.prefix)) {
      return rule.key
    }
  }
  return null
}
